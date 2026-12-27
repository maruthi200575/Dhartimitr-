import crypto from 'crypto';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { platformSettings } from '../db/schema.ts';
import type { AiQuickFaq, DiseaseReferenceEntry } from '../types/dartimitr.ts';
import { DEFAULT_DISEASE_REFERENCES } from './defaultDiseaseReferences.ts';
import { DEFAULT_QUICK_FAQS } from './defaultQuickFaqs.ts';
import { isSafeImageUrl, normalizeImageUrl } from './security.ts';

const DISEASE_REFERENCES_KEY = 'ai_disease_references';
const QUICK_FAQS_KEY = 'ai_quick_faqs';
const QUICK_FAQS_DELETED_KEY = 'ai_quick_faqs_deleted';

const CHAT_CACHE_TTL_MS = 15 * 60 * 1000;
const CHAT_CACHE_MAX_ENTRIES = 80;

interface CachedChatReply {
  reply: string;
  followUps: string[];
  expiresAt: number;
}

const chatReplyCache = new Map<string, CachedChatReply>();

export function clearChatReplyCache(): void {
  chatReplyCache.clear();
}

function normalizeCacheText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildCacheKey(params: {
  cropSlug: string;
  language: string;
  message: string;
}): string {
  return `${params.language}|${params.cropSlug}|${normalizeCacheText(params.message)}`;
}

export function getCachedChatReply(params: {
  cropSlug: string;
  language: string;
  message: string;
}): { reply: string; followUps: string[] } | null {
  const key = buildCacheKey(params);
  const entry = chatReplyCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    chatReplyCache.delete(key);
    return null;
  }
  return { reply: entry.reply, followUps: entry.followUps };
}

export function setCachedChatReply(params: {
  cropSlug: string;
  language: string;
  message: string;
  reply: string;
  followUps: string[];
}): void {
  const key = buildCacheKey(params);
  if (chatReplyCache.size >= CHAT_CACHE_MAX_ENTRIES) {
    const oldestKey = chatReplyCache.keys().next().value;
    if (oldestKey) chatReplyCache.delete(oldestKey);
  }
  chatReplyCache.set(key, {
    reply: params.reply,
    followUps: params.followUps.slice(0, 3),
    expiresAt: Date.now() + CHAT_CACHE_TTL_MS,
  });
}

async function readSettingJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const rows = await db
      .select({ value: platformSettings.value })
      .from(platformSettings)
      .where(eq(platformSettings.key, key))
      .limit(1);
    const raw = rows[0]?.value;
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch (error) {
    console.error(`Failed to read AI knowledge key "${key}":`, error);
    return fallback;
  }
}

async function writeSettingJson(key: string, value: unknown, description: string): Promise<void> {
  const serialized = JSON.stringify(value);
  await db
    .insert(platformSettings)
    .values({
      key,
      value: serialized,
      description,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: platformSettings.key,
      set: {
        value: serialized,
        description,
        updatedAt: new Date(),
      },
    });
}

async function readDiseaseReferenceOverrides(): Promise<Record<string, DiseaseReferenceEntry>> {
  const raw = await readSettingJson<Record<string, DiseaseReferenceEntry>>(
    DISEASE_REFERENCES_KEY,
    {},
  );
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return raw;
}

function mergeDiseaseReferences(
  overrides: Record<string, DiseaseReferenceEntry>,
): Record<string, DiseaseReferenceEntry> {
  return {
    ...DEFAULT_DISEASE_REFERENCES,
    ...overrides,
  };
}

export async function getDiseaseReferences(): Promise<Record<string, DiseaseReferenceEntry>> {
  const overrides = await readDiseaseReferenceOverrides();
  return mergeDiseaseReferences(overrides);
}

export async function saveDiseaseReference(
  entry: Omit<DiseaseReferenceEntry, 'updatedAt'>,
): Promise<Record<string, DiseaseReferenceEntry>> {
  const overrides = await readDiseaseReferenceOverrides();
  const slug = entry.diseaseSlug.trim().toLowerCase();
  const cleanPhotos = entry.photos
    .slice(0, 2)
    .map((p) => ({
      imageUrl: normalizeImageUrl(p.imageUrl),
      caption: (p.caption ?? '').trim().slice(0, 140),
    }))
    .filter((p) => p.imageUrl && isSafeImageUrl(p.imageUrl));

  const nextOverrides: Record<string, DiseaseReferenceEntry> = {
    ...overrides,
    [slug]: {
      diseaseSlug: slug,
      cropSlug: entry.cropSlug.trim().toLowerCase(),
      diseaseName: entry.diseaseName.trim().slice(0, 160),
      visualCue: entry.visualCue.trim().slice(0, 320),
      photos: cleanPhotos,
      updatedAt: new Date().toISOString(),
    },
  };

  await writeSettingJson(
    DISEASE_REFERENCES_KEY,
    nextOverrides,
    'Admin-managed disease visual cues and comparison photos for the 6 supported crops',
  );
  clearChatReplyCache();
  return mergeDiseaseReferences(nextOverrides);
}

export async function deleteDiseaseReference(
  diseaseSlug: string,
): Promise<Record<string, DiseaseReferenceEntry>> {
  const overrides = await readDiseaseReferenceOverrides();
  const slug = diseaseSlug.trim().toLowerCase();
  const builtIn = DEFAULT_DISEASE_REFERENCES[slug];
  if (!builtIn && !(slug in overrides)) return mergeDiseaseReferences(overrides);

  const nextOverrides = { ...overrides };
  if (builtIn) {
    // Store an explicit empty tombstone so clearing a built-in reference persists across reloads
    nextOverrides[slug] = {
      diseaseSlug: slug,
      cropSlug: builtIn.cropSlug,
      diseaseName: builtIn.diseaseName,
      visualCue: '',
      photos: [],
      updatedAt: new Date().toISOString(),
    };
  } else {
    delete nextOverrides[slug];
  }

  await writeSettingJson(
    DISEASE_REFERENCES_KEY,
    nextOverrides,
    'Admin-managed disease visual cues and comparison photos for the 6 supported crops',
  );
  clearChatReplyCache();
  return mergeDiseaseReferences(nextOverrides);
}

async function readSavedQuickFaqs(): Promise<AiQuickFaq[]> {
  const raw = await readSettingJson<AiQuickFaq[]>(QUICK_FAQS_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item) => item && typeof item.id === 'string' && typeof item.answer === 'string');
}

async function readDeletedQuickFaqIds(): Promise<string[]> {
  const raw = await readSettingJson<string[]>(QUICK_FAQS_DELETED_KEY, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
}

export async function getAiQuickFaqs(): Promise<AiQuickFaq[]> {
  const [saved, deletedIdsList] = await Promise.all([
    readSavedQuickFaqs(),
    readDeletedQuickFaqIds(),
  ]);
  const deletedIds = new Set(deletedIdsList);
  const savedById = new Set(saved.map((item) => item.id));
  const savedQuestions = new Set(saved.map((item) => normalizeCacheText(item.question)));

  const mergedDefaults = DEFAULT_QUICK_FAQS.filter(
    (item) =>
      !deletedIds.has(item.id) &&
      !savedById.has(item.id) &&
      !savedQuestions.has(normalizeCacheText(item.question)),
  );
  return [...saved, ...mergedDefaults];
}

export async function saveAiQuickFaqs(faqs: AiQuickFaq[]): Promise<AiQuickFaq[]> {
  await writeSettingJson(
    QUICK_FAQS_KEY,
    faqs,
    'Admin-managed instant chatbot FAQs for faster verified answers',
  );
  clearChatReplyCache();
  return getAiQuickFaqs();
}

export async function deleteAiQuickFaq(id: string): Promise<AiQuickFaq[]> {
  const cleanId = id.trim();
  const [saved, deletedIdsList] = await Promise.all([
    readSavedQuickFaqs(),
    readDeletedQuickFaqIds(),
  ]);
  const nextSaved = saved.filter((item) => item.id !== cleanId);
  const isBuiltIn = DEFAULT_QUICK_FAQS.some((item) => item.id === cleanId);

  const tasks: Promise<unknown>[] = [];
  if (nextSaved.length !== saved.length) {
    tasks.push(
      writeSettingJson(
        QUICK_FAQS_KEY,
        nextSaved,
        'Admin-managed instant chatbot FAQs for faster verified answers',
      ),
    );
  }
  if (isBuiltIn && !deletedIdsList.includes(cleanId)) {
    tasks.push(
      writeSettingJson(
        QUICK_FAQS_DELETED_KEY,
        [...deletedIdsList, cleanId],
        'Built-in instant chatbot FAQ IDs removed by Admin',
      ),
    );
  }
  if (tasks.length > 0) {
    await Promise.all(tasks);
    clearChatReplyCache();
  }
  return getAiQuickFaqs();
}

export function createFaqId(): string {
  return `faq_${crypto.randomBytes(6).toString('hex')}`;
}

/**
 * Strongly matches a farmer's message against active Admin FAQs.
 * Returns null unless there is a clear match so unrelated questions go straight to Gemini.
 */
export function matchQuickFaq(
  faqs: AiQuickFaq[],
  params: { message: string; cropSlug: string; language: string },
): AiQuickFaq | null {
  const normalizedMsg = normalizeCacheText(params.message);
  if (!normalizedMsg) return null;
  const msgTokens = new Set(normalizedMsg.split(' ').filter((w) => w.length >= 2));

  let best: { faq: AiQuickFaq; score: number } | null = null;

  for (const faq of faqs) {
    if (!faq.isActive) continue;
    if (faq.language !== params.language) continue;
    // Allow 'general' FAQ for any crop, or crop-specific FAQ when matching crop or user selected 'general'
    const cropMatches =
      faq.cropSlug === 'general' ||
      params.cropSlug === 'general' ||
      faq.cropSlug === params.cropSlug;
    if (!cropMatches) continue;

    const normalizedQ = normalizeCacheText(faq.question);
    let score = 0;

    // Exact or near-exact question match
    if (normalizedQ && normalizedMsg === normalizedQ) {
      score += 100;
    } else if (normalizedQ) {
      const qTokens = normalizedQ.split(' ').filter((w) => w.length >= 3);
      if (qTokens.length > 0) {
        const overlap = qTokens.filter((t) => msgTokens.has(t)).length;
        const ratio = overlap / qTokens.length;
        if (ratio >= 0.72) score += Math.round(ratio * 40);
      }
    }

    // Trigger keywords match
    const kws = (faq.keywords ?? [])
      .map((k) => normalizeCacheText(k))
      .filter((k) => k.length >= 2);
    if (kws.length > 0) {
      const matchedCount = kws.filter((kw) => normalizedMsg.includes(kw)).length;
      if (matchedCount > 0) {
        score += matchedCount * 15;
        if (matchedCount === kws.length) score += 20;
      }
    }

    // Slight preference for exact crop match
    if (faq.cropSlug === params.cropSlug && params.cropSlug !== 'general') {
      score += 5;
    }

    // Strict threshold so we only short-circuit Gemini when truly confident
    if (score >= 30 && (!best || score > best.score)) {
      best = { faq, score };
    }
  }

  return best?.faq ?? null;
}
