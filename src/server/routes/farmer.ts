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
import { ai, DARTIMITR_AI_MODEL } from '../../lib/gemini.ts';
import { LOW_CONFIDENCE_MESSAGE } from '../constants.ts';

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

    const crops = await db
      .select()
      .from(supportedCrops)
      .where(eq(supportedCrops.isActive, true));
    const diseases = await db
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
      .where(eq(cropDiseases.isActive, true));

    const cropById = new Map(crops.map((c) => [c.id, c]));
    const catalogueText = diseases
      .map((d) => {
        const crop = cropById.get(d.cropId);
        return `- cropSlug: "${crop?.slug}", diseaseSlug: "${d.slug}", name: "${d.name}", healthy: ${d.isHealthy}`;
      })
      .join('\n');

    const languageName =
      language === 'kn'
        ? 'Kannada'
        : language === 'hi'
          ? 'Hindi'
          : language === 'mr'
            ? 'Marathi'
            : language === 'te'
              ? 'Telugu'
              : 'English';

    const interaction = await ai.interactions.create({
      model: DARTIMITR_AI_MODEL,
      system_instruction: `You are DhartiMitr's strict agricultural crop vision verifier for India.
ONLY diagnose these six supported crops: rice, tomato, maize, cotton, ragi, sugarcane.
Catalogue of verified classes:
${catalogueText}

Rules:
1. If the image is blurry, too dark, not a plant/leaf/crop, or NOT one of the 6 supported crops, set isSupportedCrop=false and confidence <= 0.35.
2. If you cannot reliably tell the disease apart, return a realistic low confidence (< 0.60) and diseaseSlug="".
3. Never invent diseases outside the catalogue. Pick the closest exact diseaseSlug from the catalogue if confident.
4. Provide short practical summary text in ${languageName}.`,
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
              ? `Identify which of the 6 supported crops this image shows and inspect for visible disease or healthy condition. Respond in ${languageName}.`
              : `Farmer indicated this crop is "${requestedCropSlug}". Verify whether the image matches and identify any visible disease or healthy condition. Respond in ${languageName}.`,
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
              description: 'Exact slug from verified catalogue or empty string if uncertain',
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
          ],
        },
      },
    });

    const rawJson = interaction.output_text?.trim() || '';
    if (!rawJson) {
      throw new Error('AI vision service returned an empty response.');
    }

    const result = JSON.parse(rawJson) as {
      isSupportedCrop: boolean;
      detectedCropSlug: string;
      diseaseSlug: string;
      isHealthy: boolean;
      confidence: number;
      severity: string;
      summary: string;
      observedSymptoms: string;
    };

    const confidence = Math.max(0, Math.min(1, Number(result.confidence) || 0));
    const matchedCrop = crops.find((c) => c.slug === result.detectedCropSlug);
    const matchedDisease = diseases.find((d) => d.slug === result.diseaseSlug);

    const isLowConfidence =
      !result.isSupportedCrop || !matchedCrop || confidence < 0.6 || !matchedDisease;

    const [saved] = await db
      .insert(cropScans)
      .values({
        userId,
        requestedCropSlug,
        imageData,
        detectedCropSlug: matchedCrop?.slug ?? result.detectedCropSlug ?? 'unknown',
        detectedCropName: matchedCrop?.nameEn ?? 'Unidentified',
        diseaseId: isLowConfidence ? null : matchedDisease.id,
        diseaseName: isLowConfidence ? 'Low Confidence' : matchedDisease.name,
        isHealthy: isLowConfidence ? false : matchedDisease.isHealthy,
        confidence,
        severity: isLowConfidence ? 'unknown' : matchedDisease.severity,
        modelVersion: DARTIMITR_AI_MODEL,
        isLowConfidence,
        status: isLowConfidence ? 'low_confidence' : 'completed',
        aiSummary: isLowConfidence ? LOW_CONFIDENCE_MESSAGE : result.summary,
        symptoms: isLowConfidence
          ? result.observedSymptoms || ''
          : matchedDisease.symptoms,
        causes: isLowConfidence ? '' : matchedDisease.causes,
        organicTreatment: isLowConfidence ? '' : matchedDisease.organicTreatment,
        chemicalTreatment: isLowConfidence ? '' : matchedDisease.chemicalTreatment,
        prevention: isLowConfidence ? '' : matchedDisease.prevention,
        farmingAdvice: isLowConfidence ? '' : matchedDisease.farmingAdvice,
        language,
      })
      .returning();

    res.status(201).json({
      scan: saved,
      message: isLowConfidence ? LOW_CONFIDENCE_MESSAGE : 'Diagnosis completed.',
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
    res.status(502).json({
      error:
        'AI crop analysis is currently unavailable. Please verify your API configuration or try again shortly.',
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

    // Pull verified knowledge context from PostgreSQL
    const [diseases, schemes] = await Promise.all([
      db
        .select({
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
    ]);

    const recentHistory = await db
      .select({ role: chatMessages.role, content: chatMessages.content })
      .from(chatMessages)
      .where(eq(chatMessages.conversationId, convoId))
      .orderBy(desc(chatMessages.createdAt))
      .limit(8);

    const historyText = recentHistory
      .reverse()
      .map((m) => `${m.role === 'user' ? 'Farmer' : 'DhartiMitr'}: ${m.content}`)
      .join('\n');

    const knowledgeSnapshot =
      diseases
        .slice(0, 16)
        .map(
          (d) =>
            `${d.name}: Organic=${d.organicTreatment} | Chemical=${d.chemicalTreatment} | Prevention=${d.prevention}`,
        )
        .join('\n') +
      '\nSchemes:\n' +
      schemes.map((s) => `${s.name}: ${s.benefits} (${s.officialUrl})`).join('\n');

    const languageName =
      language === 'kn'
        ? 'Kannada (ಕನ್ನಡ)'
        : language === 'hi'
          ? 'Hindi (हिन्दी)'
          : language === 'mr'
            ? 'Marathi (मराठी)'
            : language === 'te'
              ? 'Telugu (తెలుగు)'
              : 'English';

    const contentBlocks: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; mime_type: string; data: string }
    > = [];

    if (imageData) {
      const parsedImg = parseDataUrl(imageData);
      if (parsedImg) {
        contentBlocks.push({
          type: 'image',
          mime_type: parsedImg.mimeType,
          data: parsedImg.base64,
        });
      }
    }

    contentBlocks.push({
      type: 'text',
      text: `Recent conversation:\n${historyText}\n\nLatest farmer question (crop context: ${cropSlug}): ${message}\nAnswer clearly and simply in ${languageName}.`,
    });

    const interaction = await ai.interactions.create({
      model: DARTIMITR_AI_MODEL,
      system_instruction: `You are DhartiMitr AI, a helpful multilingual smart-farming assistant for Indian farmers.
Focus primarily on the six supported crops: Rice (Paddy), Tomato, Maize, Cotton, Ragi (Finger Millet), and Sugarcane.
Respond in simple, practical, farmer-friendly ${languageName} using short paragraphs and numbered steps when helpful.
Always prefer verified treatments and official government schemes from the knowledge base below. Never fabricate chemical dosages, subsidy amounts, or government URLs. Recommend consulting the local Raitha Samparka Kendra (RSK) for chemical label verification.

Verified Knowledge Reference:
${knowledgeSnapshot}`,
      input: contentBlocks,
      store: false,
    });

    const reply =
      interaction.output_text?.trim() ||
      'I could not generate a helpful answer right now. Please try rephrasing your question.';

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

    res.json({ conversationId: convoId, message: assistantMsg });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(502).json({
      error: 'AI Assistant is temporarily unavailable. Please try again in a moment.',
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
