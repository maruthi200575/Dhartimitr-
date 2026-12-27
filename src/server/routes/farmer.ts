import { Router } from 'express';
import { and, asc, desc, eq, isNull, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  chatConversations,
  chatMessages,
  cropDiseases,
  cropScans,
  farms,
  governmentSchemes,
  notifications,
  profitCalculations,
  savedArticles,
  savedMarkets,
  savedSchemes,
  serviceEnquiries,
  serviceListings,
  serviceReviews,
  supportedCrops,
} from '../../db/schema.ts';
import { requireAuth, requireRole, type AuthRequest } from '../../middleware/auth.ts';
import { ai, DARTIMITR_AI_MODEL, DARTIMITR_FALLBACK_MODELS } from '../../lib/gemini.ts';
import { LOW_CONFIDENCE_MESSAGE } from '../constants.ts';
import {
  getAiQuickFaqs,
  getCachedChatReply,
  getDiseaseReferences,
  matchQuickFaq,
  setCachedChatReply,
} from '../aiKnowledge.ts';

export const farmerRouter = Router();

// All farmer routes require authenticated Farmer or verified Admin
farmerRouter.use(requireAuth, requireRole(['farmer', 'admin']));

const farmSchema = z.object({
  name: z.string().trim().min(2).max(120),
  location: z.string().trim().min(2).max(140),
  district: z.string().trim().min(2).max(80).default('Bengaluru Rural'),
  landArea: z.number().positive().max(100000),
  areaUnit: z.enum(['acre', 'hectare']).default('acre'),
  cropId: z.number().int().positive(),
  cropSeason: z.enum(['Kharif', 'Rabi', 'Zaid', 'Perennial']).default('Kharif'),
  plantingDate: z.string().max(30).optional().default(''),
});

const profitSchema = z.object({
  cropId: z.number().int().positive(),
  landArea: z.number().positive().max(100000),
  areaUnit: z.enum(['acre', 'hectare']).default('acre'),
  seedCost: z.number().min(0),
  fertilizerCost: z.number().min(0),
  pesticideCost: z.number().min(0),
  labourCost: z.number().min(0),
  irrigationCost: z.number().min(0),
  otherCost: z.number().min(0),
  expectedYield: z.number().min(0),
  marketPrice: z.number().min(0),
  notes: z.string().max(300).optional().default(''),
});

const scanSchema = z.object({
  imageData: z.string().min(50).max(6_000_000),
  requestedCropSlug: z
    .enum(['auto', 'rice', 'tomato', 'maize', 'cotton', 'ragi', 'sugarcane'])
    .default('auto'),
  language: z.enum(['en', 'kn', 'hi', 'mr', 'te']).default('en'),
});

const chatSendSchema = z.object({
  conversationId: z.number().int().positive().optional(),
  message: z.string().trim().min(1).max(2000),
  language: z.enum(['en', 'kn', 'hi', 'mr', 'te']).default('en'),
  cropSlug: z
    .enum(['general', 'rice', 'tomato', 'maize', 'cotton', 'ragi', 'sugarcane'])
    .default('general'),
  imageData: z.string().max(5_000_000).optional(),
});

const enquirySchema = z.object({
  listingId: z.number().int().positive(),
  message: z.string().trim().min(5).max(1000),
  farmerPhone: z.string().trim().max(24).optional().default(''),
});

const reviewSchema = z.object({
  listingId: z.number().int().positive(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(600).optional().default(''),
});

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl.trim(),
  );
  if (!match) return null;
  return {
    mimeType: match[1] === 'image/jpg' ? 'image/jpeg' : match[1],
    base64: match[2],
  };
}

function getGeminiStatusCode(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const e = error as { status?: unknown; statusCode?: unknown; code?: unknown };
  const raw = e.status ?? e.statusCode ?? e.code;
  return typeof raw === 'number' ? raw : undefined;
}

function isTransientGeminiError(error: unknown): boolean {
  const status = getGeminiStatusCode(error);
  if (status && [500, 502, 503, 504].includes(status)) return true;
  const msg = error instanceof Error ? error.message.toLowerCase() : '';
  return (
    msg.includes('overloaded') ||
    msg.includes('unavailable') ||
    msg.includes('internal error') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('fetch failed')
  );
}

const modelCooldownUntil = new Map<string, number>();

function isRateLimitError(error: unknown): boolean {
  const status = getGeminiStatusCode(error);
  if (status === 429) return true;
  const msg = error instanceof Error ? error.message.toLowerCase() : '';
  return (
    msg.includes('rate limit') ||
    msg.includes('too_many_requests') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota')
  );
}

function parseRetryCooldownMs(error: unknown): number {
  const msg = error instanceof Error ? error.message : '';
  // Match hints like "retry in 20h23m50s", "retry in 45m", or "retry in 30s"
  const match = /retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i.exec(msg);
  if (match && (match[1] || match[2] || match[3])) {
    const hours = Number(match[1] ?? 0);
    const minutes = Number(match[2] ?? 0);
    const seconds = Number(match[3] ?? 0);
    const totalMs = (hours * 3600 + minutes * 60 + seconds) * 1000;
    if (totalMs > 0) return Math.min(totalMs, 24 * 60 * 60 * 1000);
  }
  if (/per day/i.test(msg)) return 60 * 60 * 1000;
  return 60 * 1000;
}

async function callGeminiWithFallback<T>(
  fn: (model: string) => Promise<T>,
): Promise<{ result: T; model: string }> {
  const now = Date.now();
  const activeModels = DARTIMITR_FALLBACK_MODELS.filter(
    (m) => (modelCooldownUntil.get(m) ?? 0) <= now,
  );
  // If every model is currently in cooldown, still try the fallback chain once in case quota reset
  const candidates = activeModels.length > 0 ? activeModels : [...DARTIMITR_FALLBACK_MODELS];
  let lastError: unknown;

  for (const model of candidates) {
    try {
      const result = await fn(model);
      modelCooldownUntil.delete(model);
      return { result, model };
    } catch (error) {
      lastError = error;
      if (isRateLimitError(error)) {
        const cooldownMs = parseRetryCooldownMs(error);
        modelCooldownUntil.set(model, Date.now() + cooldownMs);
        console.warn(
          `Gemini model "${model}" hit rate limit; cooling down for ${Math.round(cooldownMs / 1000)}s and trying fallback if available.`,
        );
        continue;
      }
      if (isTransientGeminiError(error)) {
        await new Promise((resolve) => setTimeout(resolve, 650));
        try {
          const result = await fn(model);
          return { result, model };
        } catch (retryErr) {
          lastError = retryErr;
          if (isRateLimitError(retryErr)) {
            modelCooldownUntil.set(model, Date.now() + parseRetryCooldownMs(retryErr));
            continue;
          }
          throw retryErr;
        }
      }
      throw error;
    }
  }

  throw lastError;
}

function formatGeminiErrorMessage(error: unknown, feature: 'scan' | 'chat'): string {
  const status = getGeminiStatusCode(error);
  const msg = error instanceof Error ? error.message.toLowerCase() : '';
  if (isRateLimitError(error)) {
    if (msg.includes('per day') || /retry in\s+\d+h/i.test(msg)) {
      return 'Daily free-tier AI limit reached. Please try again later or upgrade your API key tier in Settings > Secrets. Common farming FAQs still answer instantly.';
    }
    return 'AI service is busy right now (rate limit reached). Please wait a few seconds and try again.';
  }
  if (
    status === 401 ||
    status === 403 ||
    msg.includes('api_key_invalid') ||
    msg.includes('permission_denied')
  ) {
    return 'AI service key could not be verified. Please check your Gemini API key in Settings > Secrets.';
  }
  return feature === 'scan'
    ? 'AI crop analysis is currently unavailable. Please try again shortly.'
    : 'AI Assistant is temporarily unavailable. Please try again in a moment.';
}

function getLanguageDisplayName(language: string, native = false): string {
  if (language === 'kn') return native ? 'Kannada (ಕನ್ನಡ)' : 'Kannada';
  if (language === 'hi') return native ? 'Hindi (हिन्दी)' : 'Hindi';
  if (language === 'mr') return native ? 'Marathi (मराठी)' : 'Marathi';
  if (language === 'te') return native ? 'Telugu (తెలుగు)' : 'Telugu';
  return 'English';
}

function normalizeSlug(raw: string | undefined | null): string {
  return (raw ?? '').trim().toLowerCase().replace(/\s+/g, '-');
}

function compactText(text: string | null | undefined, maxLen: number): string {
  const cleaned = (text ?? '').replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

function safeParseJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(trimmed.slice(start, end + 1));
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
          ? (parsed as Record<string, unknown>)
          : null;
      } catch {
        return null;
      }
    }
    return null;
  }
}

const DEFAULT_FOLLOW_UPS: Record<string, string[]> = {
  en: ['Organic control options?', 'When should I spray?', 'How to prevent next season?'],
  kn: ['ಸಾವಯವ ನಿಯಂತ್ರಣ ವಿಧಾನ?', 'ಸಿಂಪಡಿಸುವ ಸರಿಯಾದ ಸಮಯ?', 'ಮುಂದೆ ತಡೆಗಟ್ಟುವುದು ಹೇಗೆ?'],
  hi: ['जैविक नियंत्रण उपाय?', 'छिड़काव का सही समय?', 'अगले सीजन में बचाव कैसे करें?'],
  mr: ['सेंद्रिय नियंत्रण उपाय?', 'फवारणीची योग्य वेळ?', 'पुढच्या हंगामात प्रतिबंध कसा?'],
  te: ['సేంద్రీయ నియంత్రణ మార్గాలు?', 'పిచికారీ చేసే సరైన సమయం?', 'తదుపరి సీజన్‌లో నివారణ ఎలా?'],
};

const SCHEME_KEYWORD_RE =
  /scheme|subsid|yojana|insur|loan|kisan|pm-?kisan|bima|bhima|credit|grant|eligib|apply|portal|government|govt|money|help|fund|ಯೋಜನೆ|ಸಹಾಯಧನ|ವಿಮೆ|ಸಾಲ|योजना|सब्सिडी|बीमा|कर्ज|अनुदान|పథకం|సబ్సిడీ|బీమా/i;


// --- Farms CRUD ---
farmerRouter.get('/farms', async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select({
        id: farms.id,
        name: farms.name,
        location: farms.location,
        district: farms.district,
        landArea: farms.landArea,
        areaUnit: farms.areaUnit,
        cropId: farms.cropId,
        cropSlug: supportedCrops.slug,
        cropName: supportedCrops.nameEn,
        cropSeason: farms.cropSeason,
        plantingDate: farms.plantingDate,
        createdAt: farms.createdAt,
      })
      .from(farms)
      .innerJoin(supportedCrops, eq(farms.cropId, supportedCrops.id))
      .where(eq(farms.userId, req.appUser!.id))
      .orderBy(desc(farms.createdAt));
    res.json({ farms: rows });
  } catch (error) {
    console.error('Load farms error:', error);
    res.status(500).json({ error: 'Failed to load farms.' });
  }
});

farmerRouter.post('/farms', async (req: AuthRequest, res) => {
  try {
    const parsed = farmSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please fill in valid farm details.' });
      return;
    }
    const [created] = await db
      .insert(farms)
      .values({ ...parsed.data, userId: req.appUser!.id })
      .returning();
    res.status(201).json({ farm: created });
  } catch (error) {
    console.error('Create farm error:', error);
    res.status(500).json({ error: 'Failed to save farm.' });
  }
});

farmerRouter.put('/farms/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = farmSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      res.status(400).json({ error: 'Invalid farm update request.' });
      return;
    }
    const [updated] = await db
      .update(farms)
      .set(parsed.data)
      .where(and(eq(farms.id, id), eq(farms.userId, req.appUser!.id)))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Farm not found.' });
      return;
    }
    res.json({ farm: updated });
  } catch (error) {
    console.error('Update farm error:', error);
    res.status(500).json({ error: 'Failed to update farm.' });
  }
});

farmerRouter.delete('/farms/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid farm ID.' });
      return;
    }
    await db
      .delete(farms)
      .where(and(eq(farms.id, id), eq(farms.userId, req.appUser!.id)));
    res.json({ success: true });
  } catch (error) {
    console.error('Delete farm error:', error);
    res.status(500).json({ error: 'Failed to delete farm.' });
  }
});

// --- AI Crop Disease Scan (Gemini Vision grounded in PostgreSQL catalogue) ---
farmerRouter.get('/scans', async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(cropScans)
      .where(eq(cropScans.userId, req.appUser!.id))
      .orderBy(desc(cropScans.createdAt))
      .limit(40);
    res.json({ scans: rows });
  } catch (error) {
    console.error('Load scans error:', error);
    res.status(500).json({ error: 'Failed to load crop scan history.' });
  }
});

farmerRouter.post('/scans/analyze', async (req: AuthRequest, res) => {
  const userId = req.appUser!.id;
  try {
    const parsed = scanSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please upload a valid crop image (JPEG, PNG, or WebP).' });
      return;
    }

    const { imageData, requestedCropSlug, language } = parsed.data;
    const img = parseDataUrl(imageData);
    if (!img) {
      res.status(400).json({
        error: 'Unsupported image format. Please upload a JPEG, PNG, or WebP photograph.',
      });
      return;
    }

    const [crops, diseases, references] = await Promise.all([
      db
        .select()
        .from(supportedCrops)
        .where(eq(supportedCrops.isActive, true)),
      db
        .select({
          id: cropDiseases.id,
          cropId: cropDiseases.cropId,
          slug: cropDiseases.slug,
          name: cropDiseases.name,
          isHealthy: cropDiseases.isHealthy,
          severity: cropDiseases.severity,
          symptoms: cropDiseases.symptoms,
          causes: cropDiseases.causes,
          organicTreatment: cropDiseases.organicTreatment,
          chemicalTreatment: cropDiseases.chemicalTreatment,
          prevention: cropDiseases.prevention,
          farmingAdvice: cropDiseases.farmingAdvice,
        })
        .from(cropDiseases)
        .where(eq(cropDiseases.isActive, true)),
      getDiseaseReferences(),
    ]);

    const cropById = new Map(crops.map((c) => [c.id, c]));
    const cropBySlug = new Map(crops.map((c) => [normalizeSlug(c.slug), c]));
    const selectedCrop =
      requestedCropSlug !== 'auto' ? cropBySlug.get(normalizeSlug(requestedCropSlug)) : undefined;

    // Ground vision diagnosis with actual visual symptom checklists + Admin distinguishing cues
    const catalogueText = diseases
      .map((d) => {
        const crop = cropById.get(d.cropId);
        const isFocusCrop = !selectedCrop || crop?.id === selectedCrop.id;
        const symptomLen = isFocusCrop ? 220 : 90;
        const adminCue = references[normalizeSlug(d.slug)]?.visualCue?.trim();
        const cueSuffix = adminCue ? ` | keyCue: ${compactText(adminCue, 140)}` : '';
        return `- cropSlug: "${crop?.slug}" (${crop?.nameEn}) | diseaseSlug: "${d.slug}" | name: "${d.name}" | healthy: ${d.isHealthy} | visualSymptoms: ${compactText(d.symptoms, symptomLen)}${cueSuffix}`;
      })
      .join('\n');

    const languageName = getLanguageDisplayName(language, false);

    const { result: interaction, model: usedScanModel } = await callGeminiWithFallback((model) =>
      ai.interactions.create({
        model,
        generation_config: { thinking_level: 'low' },
        system_instruction: `You are DhartiMitr's specialist Indian crop leaf diagnostician.
ONLY diagnose these 6 supported crops: rice, tomato, maize, cotton, ragi, sugarcane.

Verified 6-crop disease catalogue with key visual symptoms:
${catalogueText}

Diagnosis Rules:
1. First verify whether the photo shows a plant leaf/stem/fruit from one of the 6 supported crops.
   - If it is NOT a plant/crop (object, person, text, blank, pitch-black) OR clearly a different crop (e.g., apple, mango, rose, potato, wheat, banana, chilli, grape, citrus), set isSupportedCrop=false, detectedCropSlug="unknown", diseaseSlug="", confidence <= 0.30.
2. If the photo IS one of the 6 supported crops (even in moderate daylight, slight blur, or partial leaf angle), set isSupportedCrop=true, pick the exact matching detectedCropSlug, and compare visible spots, rings, halos, lesions, streaks, powdery/velvety growth, yellowing, curling, or healthy green tissue against the visualSymptoms above.
   - Choose the single closest exact diseaseSlug belonging ONLY to that detectedCropSlug.
   - Note: Never invent slugs outside the catalogue and never pick a diseaseSlug from a different crop.
3. Calibrate confidence honestly between 0 and 1:
   - 0.70–0.96: Clear leaf photo with distinct matching symptoms (or clearly healthy leaf).
   - 0.40–0.64: Supported crop is recognizable, and one disease is the best match, but lighting, angle, focus, or early-stage symptoms leave some uncertainty. Add a short plain-language caveatNote explaining what makes the photo uncertain.
   - 0.00–0.34: Unreadable, severely blurred, non-plant, or unsupported crop.
4. Keep summary, observedSymptoms, and caveatNote concise and farmer-friendly in ${languageName}.`,
        input: [
          {
            type: 'image',
            mime_type: img.mimeType,
            data: img.base64,
          },
          {
            type: 'text',
            text:
              requestedCropSlug === 'auto'
                ? `Identify which of the 6 supported crops (rice, tomato, maize, cotton, ragi, sugarcane) this photo shows and match the closest verified condition using the visual symptom checklist. Respond in ${languageName}.`
                : `Farmer selected "${requestedCropSlug}". First confirm this matches "${requestedCropSlug}" (or correct to another of the 6 supported crops if unmistakably different, or reject if unsupported/non-plant). Then pick the closest exact diseaseSlug for that crop. Respond in ${languageName}.`,
          },
        ],
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              isSupportedCrop: { type: 'boolean' },
              detectedCropSlug: {
                type: 'string',
                description: 'rice | tomato | maize | cotton | ragi | sugarcane | unknown',
              },
              diseaseSlug: {
                type: 'string',
                description: 'Exact slug from the verified catalogue matching detectedCropSlug, or empty string if unsupported/unreadable',
              },
              isHealthy: { type: 'boolean' },
              confidence: {
                type: 'number',
                description: 'Calibrated confidence between 0 and 1',
              },
              severity: {
                type: 'string',
                description: 'none | low | moderate | high | unknown',
              },
              summary: { type: 'string' },
              observedSymptoms: { type: 'string' },
              caveatNote: { type: 'string' },
            },
            required: [
              'isSupportedCrop',
              'detectedCropSlug',
              'diseaseSlug',
              'isHealthy',
              'confidence',
              'severity',
              'summary',
              'observedSymptoms',
              'caveatNote',
            ],
          },
        },
      }),
    );

    const rawJson = interaction.output_text?.trim() || '';
    const parsedResult = safeParseJsonObject(rawJson);
    if (!parsedResult) {
      throw new Error('AI vision service returned an unreadable response.');
    }

    const isSupportedCrop = Boolean(parsedResult.isSupportedCrop);
    const detectedCropSlugRaw = normalizeSlug(String(parsedResult.detectedCropSlug ?? ''));
    const diseaseSlugRaw = normalizeSlug(String(parsedResult.diseaseSlug ?? ''));
    const confidence = Math.max(0, Math.min(1, Number(parsedResult.confidence) || 0));
    const aiSummaryText = String(parsedResult.summary ?? '').trim();
    const observedSymptomsText = String(parsedResult.observedSymptoms ?? '').trim();
    const caveatNoteText = String(parsedResult.caveatNote ?? '').trim();

    const matchedCrop = cropBySlug.get(detectedCropSlugRaw);
    // Strict crop-scoped disease match so one crop can never accidentally match another crop's disease
    const matchedDisease = matchedCrop
      ? diseases.find(
          (d) =>
            d.cropId === matchedCrop.id &&
            (normalizeSlug(d.slug) === diseaseSlugRaw ||
              normalizeSlug(d.name) === diseaseSlugRaw),
        )
      : undefined;

    // 3-tier confidence handling:
    // - unsupported: not one of the 6 crops, unreadable, or < 0.35 confidence
    // - caveat: supported crop + valid disease match between 0.35 and 0.64 (show best match + clear amber caveat)
    // - verified: supported crop + valid disease match >= 0.65
    let scanOutcome: 'verified' | 'caveat' | 'unsupported' = 'unsupported';
    if (isSupportedCrop && matchedCrop && matchedDisease && confidence >= 0.65) {
      scanOutcome = 'verified';
    } else if (isSupportedCrop && matchedCrop && matchedDisease && confidence >= 0.35) {
      scanOutcome = 'caveat';
    }

    const isUnsupported = scanOutcome === 'unsupported';
    const isLowConfidence = scanOutcome !== 'verified';

    const caveatSummary =
      caveatNoteText ||
      'Possible match based on visible cues, but photo clarity or lighting limits certainty. Retake a close-up in daylight or verify with your local Raitha Samparka Kendra before applying chemicals.';

    const finalSummary =
      scanOutcome === 'verified'
        ? aiSummaryText || 'Diagnosis completed against DhartiMitr verified crop records.'
        : scanOutcome === 'caveat'
          ? aiSummaryText
            ? `${aiSummaryText} Caution: ${caveatSummary}`
            : caveatSummary
          : aiSummaryText || LOW_CONFIDENCE_MESSAGE;

    const [saved] = await db
      .insert(cropScans)
      .values({
        userId,
        requestedCropSlug,
        imageData,
        detectedCropSlug: matchedCrop?.slug ?? detectedCropSlugRaw ?? 'unknown',
        detectedCropName: matchedCrop?.nameEn ?? 'Unidentified',
        diseaseId: isUnsupported ? null : matchedDisease!.id,
        diseaseName: isUnsupported ? 'Unsupported / Unclear Photo' : matchedDisease!.name,
        isHealthy: isUnsupported ? false : matchedDisease!.isHealthy,
        confidence,
        severity: isUnsupported ? 'unknown' : matchedDisease!.severity,
        modelVersion: usedScanModel,
        isLowConfidence,
        status: scanOutcome === 'verified' ? 'completed' : 'low_confidence',
        aiSummary: finalSummary,
        symptoms: isUnsupported
          ? observedSymptomsText || ''
          : observedSymptomsText
            ? `${matchedDisease!.symptoms} (Observed: ${observedSymptomsText})`
            : matchedDisease!.symptoms,
        causes: isUnsupported ? '' : matchedDisease!.causes,
        organicTreatment: isUnsupported ? '' : matchedDisease!.organicTreatment,
        chemicalTreatment: isUnsupported ? '' : matchedDisease!.chemicalTreatment,
        prevention: isUnsupported ? '' : matchedDisease!.prevention,
        farmingAdvice: isUnsupported ? '' : matchedDisease!.farmingAdvice,
        language,
      })
      .returning();

    res.status(201).json({
      scan: saved,
      scanOutcome,
      message:
        scanOutcome === 'verified'
          ? 'Diagnosis completed.'
          : scanOutcome === 'caveat'
            ? 'Best matching condition shown with caution — please confirm if unsure.'
            : LOW_CONFIDENCE_MESSAGE,
    });
  } catch (error) {
    console.error('AI crop scan error:', error);
    // Record failed attempt honestly without fabricating a prediction
    try {
      await db.insert(cropScans).values({
        userId,
        requestedCropSlug:
          typeof req.body?.requestedCropSlug === 'string'
            ? req.body.requestedCropSlug
            : 'auto',
        imageData: '',
        detectedCropSlug: '',
        detectedCropName: '',
        diseaseName: 'Scan Failed',
        confidence: 0,
        severity: 'unknown',
        modelVersion: DARTIMITR_AI_MODEL,
        isLowConfidence: true,
        status: 'failed',
        aiSummary: 'AI analysis could not be completed due to a service error.',
        language: typeof req.body?.language === 'string' ? req.body.language : 'en',
      });
    } catch {
      // ignore secondary log failure
    }
    res.status(isRateLimitError(error) ? 429 : 502).json({
      error: formatGeminiErrorMessage(error, 'scan'),
    });
  }
});

// --- AI Multilingual Farming Assistant ---
farmerRouter.get('/chat/conversations', async (req: AuthRequest, res) => {
  try {
    const convos = await db
      .select()
      .from(chatConversations)
      .where(eq(chatConversations.userId, req.appUser!.id))
      .orderBy(desc(chatConversations.updatedAt))
      .limit(20);
    res.json({ conversations: convos });
  } catch (error) {
    console.error('Load conversations error:', error);
    res.status(500).json({ error: 'Failed to load chat history.' });
  }
});

farmerRouter.get('/chat/conversations/:id/messages', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid conversation ID.' });
      return;
    }
    const owns = await db
      .select({ id: chatConversations.id })
      .from(chatConversations)
      .where(and(eq(chatConversations.id, id), eq(chatConversations.userId, req.appUser!.id)))
      .limit(1);
    if (owns.length === 0) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }
    const messages = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, id))
      .orderBy(asc(chatMessages.createdAt));
    res.json({ messages });
  } catch (error) {
    console.error('Load chat messages error:', error);
    res.status(500).json({ error: 'Failed to load messages.' });
  }
});

farmerRouter.post('/chat/send', async (req: AuthRequest, res) => {
  try {
    const parsed = chatSendSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid farming question.' });
      return;
    }
    const { message, language, cropSlug, imageData } = parsed.data;
    const userId = req.appUser!.id;

    let convoId = parsed.data.conversationId;
    if (convoId) {
      const owns = await db
        .select({ id: chatConversations.id })
        .from(chatConversations)
        .where(and(eq(chatConversations.id, convoId), eq(chatConversations.userId, userId)))
        .limit(1);
      if (owns.length === 0) {
        convoId = undefined;
      }
    }

    if (!convoId) {
      const [created] = await db
        .insert(chatConversations)
        .values({
          userId,
          title: message.slice(0, 60),
          language,
          cropSlug,
        })
        .returning();
      convoId = created.id;
    }

    await db.insert(chatMessages).values({
      conversationId: convoId,
      role: 'user',
      content: message,
      imageData: imageData ?? '',
      language,
    });

    const parsedImg = imageData ? parseDataUrl(imageData) : null;

    // Pull lean, relevant knowledge context & Admin FAQs from PostgreSQL in parallel
    const [crops, diseases, schemes, recentHistory, references, quickFaqs] = await Promise.all([
      db
        .select({ id: supportedCrops.id, slug: supportedCrops.slug, nameEn: supportedCrops.nameEn })
        .from(supportedCrops)
        .where(eq(supportedCrops.isActive, true)),
      db
        .select({
          cropId: cropDiseases.cropId,
          slug: cropDiseases.slug,
          name: cropDiseases.name,
          symptoms: cropDiseases.symptoms,
          organicTreatment: cropDiseases.organicTreatment,
          chemicalTreatment: cropDiseases.chemicalTreatment,
          prevention: cropDiseases.prevention,
        })
        .from(cropDiseases)
        .where(eq(cropDiseases.isActive, true)),
      db
        .select({
          name: governmentSchemes.name,
          benefits: governmentSchemes.benefits,
          officialUrl: governmentSchemes.officialUrl,
        })
        .from(governmentSchemes)
        .where(eq(governmentSchemes.isPublished, true)),
      db
        .select({ role: chatMessages.role, content: chatMessages.content })
        .from(chatMessages)
        .where(eq(chatMessages.conversationId, convoId))
        .orderBy(desc(chatMessages.createdAt))
        .limit(6),
      getDiseaseReferences(),
      getAiQuickFaqs(),
    ]);

    const isFreshStandalone = !parsedImg && recentHistory.length <= 1;

    // 1. Instant verified Admin FAQ match (text-only) — sub-100ms response, zero AI wait
    if (!parsedImg) {
      const matchedFaq = matchQuickFaq(quickFaqs, { message, cropSlug, language });
      if (matchedFaq) {
        const faqFollowUps =
          matchedFaq.followUps.length > 0
            ? matchedFaq.followUps.slice(0, 3)
            : (DEFAULT_FOLLOW_UPS[language] ?? DEFAULT_FOLLOW_UPS.en);
        const [assistantMsg] = await db
          .insert(chatMessages)
          .values({
            conversationId: convoId,
            role: 'assistant',
            content: matchedFaq.answer,
            language,
          })
          .returning();
        await db
          .update(chatConversations)
          .set({ updatedAt: new Date(), language })
          .where(eq(chatConversations.id, convoId));
        res.json({
          conversationId: convoId,
          message: assistantMsg,
          followUps: faqFollowUps,
          source: 'faq',
        });
        return;
      }
    }

    // 2. Short-lived server cache for identical standalone text questions
    if (isFreshStandalone) {
      const cached = getCachedChatReply({ cropSlug, language, message });
      if (cached) {
        const [assistantMsg] = await db
          .insert(chatMessages)
          .values({
            conversationId: convoId,
            role: 'assistant',
            content: cached.reply,
            language,
          })
          .returning();
        await db
          .update(chatConversations)
          .set({ updatedAt: new Date(), language })
          .where(eq(chatConversations.id, convoId));
        res.json({
          conversationId: convoId,
          message: assistantMsg,
          followUps: cached.followUps,
          source: 'cache',
        });
        return;
      }
    }

    const cropById = new Map(crops.map((c) => [c.id, c]));
    const lowerMessage = message.toLowerCase();
    const keywords = lowerMessage
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4);

    // Keep prompt lean & accurate: focus diseases on the selected crop or keyword matches
    let relevantDiseases = diseases;
    if (cropSlug !== 'general') {
      const targetCrop = crops.find((c) => normalizeSlug(c.slug) === cropSlug);
      if (targetCrop) {
        relevantDiseases = diseases.filter((d) => d.cropId === targetCrop.id);
      }
    } else if (keywords.length > 0) {
      const scored = diseases
        .map((d) => {
          const cropName = (cropById.get(d.cropId)?.nameEn ?? '').toLowerCase();
          const adminCue = (references[normalizeSlug(d.slug)]?.visualCue ?? '').toLowerCase();
          const haystack = `${cropName} ${d.name} ${d.symptoms} ${adminCue}`.toLowerCase();
          const score = keywords.reduce((acc, kw) => acc + (haystack.includes(kw) ? 1 : 0), 0);
          return { d, score };
        })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6);
      relevantDiseases = scored.length > 0 ? scored.map((x) => x.d) : diseases.slice(0, 6);
    } else {
      relevantDiseases = diseases.slice(0, 6);
    }

    const diseaseSnapshot = relevantDiseases
      .map((d) => {
        const cropLabel = cropById.get(d.cropId)?.nameEn ?? 'Crop';
        const adminCue = references[normalizeSlug(d.slug)]?.visualCue?.trim();
        const cueNote = adminCue ? ` | Cue=${compactText(adminCue, 90)}` : '';
        return `[${cropLabel}] ${d.name}: Org=${compactText(d.organicTreatment, 110)} | Chem=${compactText(d.chemicalTreatment, 110)} | Prev=${compactText(d.prevention, 90)}${cueNote}`;
      })
      .join('\n');

    const wantsSchemes = SCHEME_KEYWORD_RE.test(message);
    const schemeSnapshot = wantsSchemes
      ? schemes
          .map((s) => `${s.name}: ${compactText(s.benefits, 120)} (${s.officialUrl})`)
          .join('\n')
      : `Available schemes: ${schemes.map((s) => s.name).join(', ')}`;

    const historyText = recentHistory
      .reverse()
      .map(
        (m) =>
          `${m.role === 'user' ? 'Farmer' : 'DhartiMitr'}: ${compactText(m.content, 360)}`,
      )
      .join('\n');

    const languageName = getLanguageDisplayName(language, true);

    const contentBlocks: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; mime_type: string; data: string }
    > = [];

    if (parsedImg) {
      contentBlocks.push({
        type: 'image',
        mime_type: parsedImg.mimeType,
        data: parsedImg.base64,
      });
    }

    contentBlocks.push({
      type: 'text',
      text: `Recent chat:\n${historyText}\n\nCrop focus: ${cropSlug}\nFarmer question: ${message}\nReply clearly and briefly in ${languageName}, plus 3 short follow-up questions.`,
    });

    const { result: interaction } = await callGeminiWithFallback((model) =>
      ai.interactions.create({
        model,
        // Use minimal thinking for fast text answers; low when analyzing an attached leaf photo
        generation_config: { thinking_level: parsedImg ? 'low' : 'minimal' },
        system_instruction: `You are the DhartiMitr Agricultural Assistant helping farmers in Karnataka and India.

Rules:
1. If the question IS related to agriculture (crop diseases, pests, fertilizers, soil, irrigation, weather, mandi prices, farm profit, or government schemes):
   - Give a clear, practical, farmer-friendly answer in 3–4 short lines.
   - Prioritize guidance for the 6 supported crops: Rice (Paddy), Tomato, Maize, Cotton, Ragi, and Sugarcane, while still helping with general farming questions.
   - Ground treatments and schemes in the verified reference below. Always advise consulting a local Krishi Vigyan Kendra (KVK) or agriculture officer before using heavy chemical pesticides.
   - Reply in ${languageName} (matching the user's language, e.g. English, Kannada, or Hindi).
2. If the question is NOT related to agriculture:
   - Politely decline and redirect back to farming. In English reply with: "I can only help with farming, crops, mandi prices, weather, and government schemes. Please ask an agriculture-related question!" (translate naturally if replying in another language).
3. Never make up exact live prices, dosages you are unsure of, subsidy amounts, URLs, or government scheme deadlines.
4. Always return 3 very short, helpful followUps (under 7 words each) in ${languageName} that the farmer might tap next (for off-topic replies, suggest 3 helpful farming questions).

Verified Reference:
${diseaseSnapshot}
${schemeSnapshot}`,
        input: contentBlocks,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: {
                type: 'string',
                description: 'Short, practical farmer-friendly answer in the requested language',
              },
              followUps: {
                type: 'array',
                items: { type: 'string' },
                description: 'Exactly 3 short tap-friendly follow-up questions under 7 words each',
              },
            },
            required: ['reply', 'followUps'],
          },
        },
      }),
    );

    const rawOutput = interaction.output_text?.trim() || '';
    const parsedChat = safeParseJsonObject(rawOutput);
    const reply =
      typeof parsedChat?.reply === 'string' && parsedChat.reply.trim()
        ? parsedChat.reply.trim()
        : rawOutput ||
          'I could not generate a helpful answer right now. Please try rephrasing your question.';

    const rawFollowUps = Array.isArray(parsedChat?.followUps)
      ? parsedChat.followUps
          .map((item) => (typeof item === 'string' ? item.trim() : ''))
          .filter((s) => s.length > 0 && s.length <= 70)
          .slice(0, 3)
      : [];
    const followUps =
      rawFollowUps.length > 0
        ? rawFollowUps
        : (DEFAULT_FOLLOW_UPS[language] ?? DEFAULT_FOLLOW_UPS.en);

    if (isFreshStandalone && parsedChat?.reply) {
      setCachedChatReply({ cropSlug, language, message, reply, followUps });
    }

    const [assistantMsg] = await db
      .insert(chatMessages)
      .values({
        conversationId: convoId,
        role: 'assistant',
        content: reply,
        language,
      })
      .returning();

    await db
      .update(chatConversations)
      .set({ updatedAt: new Date(), language })
      .where(eq(chatConversations.id, convoId));

    res.json({ conversationId: convoId, message: assistantMsg, followUps, source: 'ai' });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(isRateLimitError(error) ? 429 : 502).json({
      error: formatGeminiErrorMessage(error, 'chat'),
    });
  }
});

// --- Profit Calculator CRUD ---
farmerRouter.get('/profits', async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select({
        id: profitCalculations.id,
        cropId: profitCalculations.cropId,
        cropSlug: supportedCrops.slug,
        cropName: supportedCrops.nameEn,
        landArea: profitCalculations.landArea,
        areaUnit: profitCalculations.areaUnit,
        seedCost: profitCalculations.seedCost,
        fertilizerCost: profitCalculations.fertilizerCost,
        pesticideCost: profitCalculations.pesticideCost,
        labourCost: profitCalculations.labourCost,
        irrigationCost: profitCalculations.irrigationCost,
        otherCost: profitCalculations.otherCost,
        expectedYield: profitCalculations.expectedYield,
        marketPrice: profitCalculations.marketPrice,
        totalInvestment: profitCalculations.totalInvestment,
        expectedRevenue: profitCalculations.expectedRevenue,
        netProfit: profitCalculations.netProfit,
        roi: profitCalculations.roi,
        notes: profitCalculations.notes,
        createdAt: profitCalculations.createdAt,
      })
      .from(profitCalculations)
      .innerJoin(supportedCrops, eq(profitCalculations.cropId, supportedCrops.id))
      .where(eq(profitCalculations.userId, req.appUser!.id))
      .orderBy(desc(profitCalculations.createdAt));
    res.json({ calculations: rows });
  } catch (error) {
    console.error('Load profits error:', error);
    res.status(500).json({ error: 'Failed to load saved calculations.' });
  }
});

farmerRouter.post('/profits', async (req: AuthRequest, res) => {
  try {
    const parsed = profitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter valid non-negative numbers for expenses and yield.' });
      return;
    }
    const d = parsed.data;
    const totalInvestment =
      d.seedCost +
      d.fertilizerCost +
      d.pesticideCost +
      d.labourCost +
      d.irrigationCost +
      d.otherCost;
    const expectedRevenue = d.expectedYield * d.marketPrice;
    const netProfit = expectedRevenue - totalInvestment;
    const roi = totalInvestment > 0 ? Math.round((netProfit / totalInvestment) * 10000) / 100 : 0;

    const [created] = await db
      .insert(profitCalculations)
      .values({
        ...d,
        userId: req.appUser!.id,
        totalInvestment,
        expectedRevenue,
        netProfit,
        roi,
      })
      .returning();
    res.status(201).json({ calculation: created });
  } catch (error) {
    console.error('Save profit calculation error:', error);
    res.status(500).json({ error: 'Failed to save calculation.' });
  }
});

farmerRouter.delete('/profits/:id', async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    await db
      .delete(profitCalculations)
      .where(and(eq(profitCalculations.id, id), eq(profitCalculations.userId, req.appUser!.id)));
    res.json({ success: true });
  } catch (error) {
    console.error('Delete profit error:', error);
    res.status(500).json({ error: 'Failed to delete calculation.' });
  }
});

// --- Saved Schemes, Markets & Articles ---
farmerRouter.get('/saved', async (req: AuthRequest, res) => {
  try {
    const uid = req.appUser!.id;
    const [schemes, markets, articles] = await Promise.all([
      db.select({ schemeId: savedSchemes.schemeId }).from(savedSchemes).where(eq(savedSchemes.userId, uid)),
      db.select().from(savedMarkets).where(eq(savedMarkets.userId, uid)),
      db.select({ articleId: savedArticles.articleId }).from(savedArticles).where(eq(savedArticles.userId, uid)),
    ]);
    res.json({
      schemeIds: schemes.map((s) => s.schemeId),
      markets,
      articleIds: articles.map((a) => a.articleId),
    });
  } catch (error) {
    console.error('Load saved items error:', error);
    res.status(500).json({ error: 'Failed to load saved items.' });
  }
});

farmerRouter.post('/saved/schemes/:schemeId', async (req: AuthRequest, res) => {
  try {
    const schemeId = Number(req.params.schemeId);
    const uid = req.appUser!.id;
    const existing = await db
      .select()
      .from(savedSchemes)
      .where(and(eq(savedSchemes.userId, uid), eq(savedSchemes.schemeId, schemeId)))
      .limit(1);
    if (existing.length > 0) {
      await db.delete(savedSchemes).where(eq(savedSchemes.id, existing[0].id));
      res.json({ saved: false });
    } else {
      await db.insert(savedSchemes).values({ userId: uid, schemeId });
      res.json({ saved: true });
    }
  } catch (error) {
    console.error('Toggle scheme error:', error);
    res.status(500).json({ error: 'Failed to update saved scheme.' });
  }
});

farmerRouter.post('/saved/markets', async (req: AuthRequest, res) => {
  try {
    const cropId = Number(req.body?.cropId);
    const mandiName = typeof req.body?.mandiName === 'string' ? req.body.mandiName.trim() : '';
    if (!Number.isInteger(cropId) || !mandiName) {
      res.status(400).json({ error: 'Invalid market selection.' });
      return;
    }
    const uid = req.appUser!.id;
    const existing = await db
      .select()
      .from(savedMarkets)
      .where(
        and(
          eq(savedMarkets.userId, uid),
          eq(savedMarkets.cropId, cropId),
          eq(savedMarkets.mandiName, mandiName),
        ),
      )
      .limit(1);
    if (existing.length > 0) {
      await db.delete(savedMarkets).where(eq(savedMarkets.id, existing[0].id));
      res.json({ saved: false });
    } else {
      await db.insert(savedMarkets).values({ userId: uid, cropId, mandiName });
      res.json({ saved: true });
    }
  } catch (error) {
    console.error('Toggle market error:', error);
    res.status(500).json({ error: 'Failed to update saved market.' });
  }
});

// --- Service Enquiries & Reviews (Farmer -> Provider) ---
farmerRouter.get('/enquiries', async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select({
        id: serviceEnquiries.id,
        listingId: serviceEnquiries.listingId,
        serviceName: serviceListings.serviceName,
        message: serviceEnquiries.message,
        providerResponse: serviceEnquiries.providerResponse,
        status: serviceEnquiries.status,
        createdAt: serviceEnquiries.createdAt,
        updatedAt: serviceEnquiries.updatedAt,
      })
      .from(serviceEnquiries)
      .innerJoin(serviceListings, eq(serviceEnquiries.listingId, serviceListings.id))
      .where(eq(serviceEnquiries.farmerId, req.appUser!.id))
      .orderBy(desc(serviceEnquiries.createdAt));
    res.json({ enquiries: rows });
  } catch (error) {
    console.error('Load farmer enquiries error:', error);
    res.status(500).json({ error: 'Failed to load enquiries.' });
  }
});

farmerRouter.post('/enquiries', async (req: AuthRequest, res) => {
  try {
    const parsed = enquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please write a short enquiry message.' });
      return;
    }
    const listingRows = await db
      .select()
      .from(serviceListings)
      .where(
        and(
          eq(serviceListings.id, parsed.data.listingId),
          eq(serviceListings.approvalStatus, 'approved'),
        ),
      )
      .limit(1);
    if (listingRows.length === 0) {
      res.status(404).json({ error: 'Service listing not available.' });
      return;
    }
    const listing = listingRows[0];
    const [created] = await db
      .insert(serviceEnquiries)
      .values({
        listingId: listing.id,
        providerId: listing.providerId,
        farmerId: req.appUser!.id,
        farmerName: req.appUser!.fullName || 'Farmer',
        farmerPhone: parsed.data.farmerPhone || req.appUser!.phone || '',
        message: parsed.data.message,
        status: 'open',
      })
      .returning();

    res.status(201).json({ enquiry: created });
  } catch (error) {
    console.error('Create enquiry error:', error);
    res.status(500).json({ error: 'Failed to send enquiry.' });
  }
});

farmerRouter.post('/reviews', async (req: AuthRequest, res) => {
  try {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please choose a rating between 1 and 5.' });
      return;
    }
    const [created] = await db
      .insert(serviceReviews)
      .values({
        listingId: parsed.data.listingId,
        farmerId: req.appUser!.id,
        farmerName: req.appUser!.fullName || 'Farmer',
        rating: parsed.data.rating,
        comment: parsed.data.comment,
      })
      .returning();
    res.status(201).json({ review: created });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

// --- Notifications ---
farmerRouter.get('/notifications', async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(notifications)
      .where(
        or(
          eq(notifications.userId, req.appUser!.id),
          and(
            isNull(notifications.userId),
            or(eq(notifications.targetRole, 'all'), eq(notifications.targetRole, 'farmer')),
          ),
        ),
      )
      .orderBy(desc(notifications.createdAt))
      .limit(20);
    res.json({ notifications: rows });
  } catch (error) {
    console.error('Load notifications error:', error);
    res.status(500).json({ error: 'Failed to load notifications.' });
  }
});
