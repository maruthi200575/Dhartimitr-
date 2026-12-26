import { and, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { marketPrices, supportedCrops } from '../db/schema.ts';

const AGMARKNET_RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070';
const TARGET_PER_CROP = 12;
const SYNC_COOLDOWN_MS = 30 * 60 * 1000; // 30 min after successful sync
const RETRY_COOLDOWN_MS = 5 * 60 * 1000; // 5 min after transient timeout/outage
const PRIMARY_TIMEOUT_MS = 20_000;
const FALLBACK_TIMEOUT_MS = 18_000;

let lastSyncAttemptAt = 0;
let lastSyncSucceeded = false;
let lastSyncStatus: 'live' | 'not_configured' | 'unavailable' = 'not_configured';
let activeSyncPromise: Promise<SyncResult> | null = null;

export interface SyncResult {
  status: 'live' | 'not_configured' | 'unavailable';
  fetchedCount: number;
  insertedCount: number;
  updatedCount: number;
  byCrop?: Record<string, number>;
  message: string;
}

interface AgmarknetRecord {
  state?: string;
  district?: string;
  market?: string;
  commodity?: string;
  variety?: string;
  arrival_date?: string;
  min_price?: string | number;
  max_price?: string | number;
  modal_price?: string | number;
}

interface ActiveCrop {
  id: number;
  slug: string;
  nameEn: string;
}

function getApiKey(): string {
  return (process.env.DATA_GOV_API_KEY || '').trim();
}

export function isLiveFeedConfigured(): boolean {
  return getApiKey().length > 0;
}

export function getLiveFeedStatus(): 'live' | 'not_configured' | 'unavailable' {
  if (!isLiveFeedConfigured()) return 'not_configured';
  return lastSyncStatus;
}

function parseArrivalDate(raw?: string): string {
  const value = (raw || '').trim();
  const ddmmyyyy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (ddmmyyyy) {
    const [, dd, mm, yyyy] = ddmmyyyy;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  return new Date().toISOString().slice(0, 10);
}

function parsePositiveInt(raw?: string | number): number {
  const n = Math.round(Number(raw));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

const CROP_MATCH_CONFIGS: Array<{
  slug: string;
  terms: string[];
  commodities: string[];
}> = [
  {
    slug: 'rice',
    terms: ['paddy', 'rice', 'dhan'],
    commodities: ['Paddy(Dhan)(Common)', 'Paddy(Common)', 'Paddy(Dhan)(Basmati)', 'Rice'],
  },
  {
    slug: 'tomato',
    terms: ['tomato'],
    commodities: ['Tomato'],
  },
  {
    slug: 'maize',
    terms: ['maize', 'corn'],
    commodities: ['Maize'],
  },
  {
    slug: 'cotton',
    terms: ['cotton', 'kapas'],
    commodities: ['Cotton'],
  },
  {
    slug: 'ragi',
    terms: ['ragi', 'finger millet'],
    commodities: ['Ragi (Finger Millet)', 'Ragi'],
  },
  {
    slug: 'sugarcane',
    terms: ['sugarcane', 'sugar cane'],
    commodities: ['Sugarcane'],
  },
];

function matchCrop(commodityRaw: string, crops: ActiveCrop[]): ActiveCrop | null {
  const commodity = commodityRaw.toLowerCase().trim();
  if (!commodity) return null;

  for (const rule of CROP_MATCH_CONFIGS) {
    if (rule.terms.some((term) => commodity.includes(term))) {
      const hit = crops.find((c) => c.slug === rule.slug);
      if (hit) return hit;
    }
  }

  for (const crop of crops) {
    const cleanName = crop.nameEn.toLowerCase().split('(')[0].trim();
    if (cleanName.length >= 3 && commodity.includes(cleanName)) {
      return crop;
    }
  }

  return null;
}

function isTimeoutError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name?: unknown }).name) : '';
  const msg = 'message' in err ? String((err as { message?: unknown }).message) : '';
  return name === 'TimeoutError' || name === 'AbortError' || msg.toLowerCase().includes('timeout');
}

async function fetchAgmarknetPage(
  apiKey: string,
  options: { state?: string; commodity?: string; limit: number; offset?: number; timeoutMs: number },
): Promise<AgmarknetRecord[]> {
  const url = new URL(`https://api.data.gov.in/resource/${AGMARKNET_RESOURCE_ID}`);
  url.searchParams.set('api-key', apiKey);
  url.searchParams.set('format', 'json');
  url.searchParams.set('limit', String(options.limit));
  if (options.offset && options.offset > 0) {
    url.searchParams.set('offset', String(options.offset));
  }
  if (options.state) {
    url.searchParams.set('filters[state]', options.state);
  }
  if (options.commodity) {
    url.searchParams.set('filters[commodity]', options.commodity);
  }

  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(options.timeoutMs),
  });
  if (!res.ok) {
    throw new Error(`data.gov.in returned HTTP ${res.status}`);
  }
  const payload = (await res.json()) as { records?: AgmarknetRecord[] };
  return Array.isArray(payload.records) ? payload.records : [];
}

function makeDedupeKey(cropId: number, mandiName: string, priceDate: string): string {
  return `${cropId}|${mandiName.toLowerCase()}|${priceDate}`;
}

function normalizeMandiName(raw?: string): string {
  const mandiRaw = (raw || '').trim();
  if (!mandiRaw) return '';
  return mandiRaw.toUpperCase().includes('APMC') ? mandiRaw : `${mandiRaw} APMC`;
}

function isUsableRecord(r: AgmarknetRecord): boolean {
  return Boolean((r.market || '').trim()) && parsePositiveInt(r.modal_price) > 0;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(
  apiKey: string,
  options: { state?: string; commodity?: string; limit: number; offset?: number; timeoutMs: number },
): Promise<AgmarknetRecord[]> {
  try {
    return await fetchAgmarknetPage(apiKey, options);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const shouldRetry = isTimeoutError(err) || msg.includes('429') || msg.includes('503');
    if (!shouldRetry) throw err;
    await sleep(600);
    return fetchAgmarknetPage(apiKey, {
      ...options,
      limit: Math.min(options.limit, 100),
      timeoutMs: FALLBACK_TIMEOUT_MS,
    });
  }
}

function isKarnatakaState(stateRaw?: string): boolean {
  return (stateRaw || '').trim().toLowerCase() === 'karnataka';
}

async function collectRecordsPerCrop(
  apiKey: string,
  crops: ActiveCrop[],
): Promise<{ records: AgmarknetRecord[]; totalFetched: number }> {
  const kaPerCrop = new Map<string, AgmarknetRecord[]>();
  const natPerCrop = new Map<string, AgmarknetRecord[]>();
  const seenKeys = new Map<string, Set<string>>();
  let totalFetched = 0;

  for (const crop of crops) {
    kaPerCrop.set(crop.slug, []);
    natPerCrop.set(crop.slug, []);
    seenKeys.set(crop.slug, new Set());
  }

  const addIfNeeded = (r: AgmarknetRecord): boolean => {
    if (!isUsableRecord(r)) return false;
    const crop = matchCrop(r.commodity || '', crops);
    if (!crop) return false;

    const isKa = isKarnatakaState(r.state);
    const bucket = isKa ? kaPerCrop.get(crop.slug)! : natPerCrop.get(crop.slug)!;
    if (bucket.length >= TARGET_PER_CROP) return false;

    const seen = seenKeys.get(crop.slug)!;
    const mandiName = normalizeMandiName(r.market);
    const priceDate = parseArrivalDate(r.arrival_date);
    const key = makeDedupeKey(crop.id, mandiName, priceDate);
    if (seen.has(key)) return false;

    seen.add(key);
    bucket.push(r);
    return true;
  };

  // Stage 1: Dedicated Karnataka APMC sweeps (captures all 6 crops across Karnataka mandis)
  for (const offset of [0, 500, 1000]) {
    const kaStillShort = crops.some(
      (c) => (kaPerCrop.get(c.slug)?.length ?? 0) < TARGET_PER_CROP,
    );
    if (!kaStillShort) break;
    if (offset > 0) await sleep(300);
    try {
      const kaBroad = await fetchWithRetry(apiKey, {
        state: 'Karnataka',
        limit: 500,
        offset,
        timeoutMs: PRIMARY_TIMEOUT_MS,
      });
      totalFetched += kaBroad.length;
      for (const row of kaBroad) addIfNeeded(row);
      if (kaBroad.length < 500) break;
    } catch (err) {
      console.warn(
        `AGMARKNET Karnataka sweep (offset=${offset}) skipped:`,
        err instanceof Error ? err.message : String(err),
      );
      break;
    }
  }

  // Stage 2: Targeted sequential Karnataka commodity queries for any crop still below 12 KA rows
  for (const config of CROP_MATCH_CONFIGS) {
    if (!kaPerCrop.has(config.slug)) continue;
    if (kaPerCrop.get(config.slug)!.length >= TARGET_PER_CROP) continue;

    for (const commodity of config.commodities) {
      if (kaPerCrop.get(config.slug)!.length >= TARGET_PER_CROP) break;
      await sleep(250);
      try {
        const kaRows = await fetchWithRetry(apiKey, {
          state: 'Karnataka',
          commodity,
          limit: TARGET_PER_CROP * 3,
          timeoutMs: PRIMARY_TIMEOUT_MS,
        });
        totalFetched += kaRows.length;
        for (const row of kaRows) addIfNeeded(row);
      } catch (err) {
        console.warn(
          `AGMARKNET Karnataka query skipped for ${commodity}:`,
          err instanceof Error ? err.message : String(err),
        );
      }
    }
  }

  // Stage 3: Targeted sequential All-India commodity queries for any crop still below 12 national rows
  for (const config of CROP_MATCH_CONFIGS) {
    if (!natPerCrop.has(config.slug)) continue;
    if (natPerCrop.get(config.slug)!.length >= TARGET_PER_CROP) continue;

    for (const commodity of config.commodities) {
      if (natPerCrop.get(config.slug)!.length >= TARGET_PER_CROP) break;
      await sleep(250);
      try {
        const natRows = await fetchWithRetry(apiKey, {
          commodity,
          limit: TARGET_PER_CROP * 2,
          timeoutMs: FALLBACK_TIMEOUT_MS,
        });
        totalFetched += natRows.length;
        for (const row of natRows) addIfNeeded(row);
      } catch (err) {
        console.warn(
          `AGMARKNET national query skipped for ${commodity}:`,
          err instanceof Error ? err.message : String(err),
        );
      }
    }
  }

  // Stage 4: Broad national fallback if any crop still lacks national rows
  const natStillShort = crops.some(
    (c) => (natPerCrop.get(c.slug)?.length ?? 0) < TARGET_PER_CROP,
  );
  if (natStillShort) {
    await sleep(300);
    try {
      const natBroad = await fetchWithRetry(apiKey, {
        limit: 500,
        offset: 0,
        timeoutMs: PRIMARY_TIMEOUT_MS,
      });
      totalFetched += natBroad.length;
      for (const row of natBroad) addIfNeeded(row);
    } catch (err) {
      console.warn(
        'AGMARKNET national sweep skipped:',
        err instanceof Error ? err.message : String(err),
      );
    }
  }

  const allRecords: AgmarknetRecord[] = [];
  for (const crop of crops) {
    allRecords.push(...(kaPerCrop.get(crop.slug) ?? []));
    allRecords.push(...(natPerCrop.get(crop.slug) ?? []));
  }
  return { records: allRecords, totalFetched };
}

async function runSync(): Promise<SyncResult> {
  const apiKey = getApiKey();
  if (!apiKey) {
    lastSyncStatus = 'not_configured';
    lastSyncSucceeded = false;
    return {
      status: 'not_configured',
      fetchedCount: 0,
      insertedCount: 0,
      updatedCount: 0,
      message: 'DATA_GOV_API_KEY is not configured in server Secrets yet.',
    };
  }

  lastSyncAttemptAt = Date.now();
  try {
    const crops = await db
      .select({
        id: supportedCrops.id,
        slug: supportedCrops.slug,
        nameEn: supportedCrops.nameEn,
      })
      .from(supportedCrops)
      .where(eq(supportedCrops.isActive, true));

    if (crops.length === 0) {
      lastSyncSucceeded = false;
      return {
        status: 'unavailable',
        fetchedCount: 0,
        insertedCount: 0,
        updatedCount: 0,
        message: 'No active crops found to match mandi prices.',
      };
    }

    const { records, totalFetched } = await collectRecordsPerCrop(apiKey, crops);

    let insertedCount = 0;
    let updatedCount = 0;
    const byCrop: Record<string, number> = {};
    const seenKeys = new Set<string>();

    for (const r of records) {
      const crop = matchCrop(r.commodity || '', crops);
      if (!crop) continue;

      const mandiName = normalizeMandiName(r.market);
      const district = (r.district || (r.market || '').trim() || 'Karnataka').trim();
      const state = (r.state || 'Karnataka').trim();
      if (!mandiName) continue;

      const priceDate = parseArrivalDate(r.arrival_date);
      const dedupeKey = makeDedupeKey(crop.id, mandiName, priceDate);
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const modalPrice = parsePositiveInt(r.modal_price);
      const minPrice = parsePositiveInt(r.min_price) || modalPrice;
      const maxPrice = parsePositiveInt(r.max_price) || modalPrice;
      if (modalPrice <= 0) continue;

      const safeMin = Math.min(minPrice, modalPrice);
      const safeMax = Math.max(maxPrice, modalPrice);

      const existing = await db
        .select({ id: marketPrices.id, sourceType: marketPrices.sourceType })
        .from(marketPrices)
        .where(
          and(
            eq(marketPrices.cropId, crop.id),
            eq(marketPrices.mandiName, mandiName),
            eq(marketPrices.priceDate, priceDate),
          ),
        )
        .limit(1);

      if (existing.length > 0) {
        if (existing[0].sourceType === 'admin') {
          byCrop[crop.slug] = (byCrop[crop.slug] ?? 0) + 1;
          continue;
        }
        await db
          .update(marketPrices)
          .set({
            location: `${district}, ${state}`,
            district,
            state,
            minPrice: safeMin,
            maxPrice: safeMax,
            modalPrice,
            priceUnit: 'INR / Quintal',
            sourceType: 'live',
            updatedAt: new Date(),
          })
          .where(eq(marketPrices.id, existing[0].id));
        updatedCount += 1;
      } else {
        await db.insert(marketPrices).values({
          cropId: crop.id,
          mandiName,
          location: `${district}, ${state}`,
          district,
          state,
          minPrice: safeMin,
          maxPrice: safeMax,
          modalPrice,
          priceUnit: 'INR / Quintal',
          sourceType: 'live',
          priceDate,
        });
        insertedCount += 1;
      }

      byCrop[crop.slug] = (byCrop[crop.slug] ?? 0) + 1;
    }

    lastSyncSucceeded = true;
    lastSyncStatus = 'live';
    const totalSynced = insertedCount + updatedCount;
    console.log(
      `AGMARKNET per-crop sync done (fetched=${totalFetched}, inserted=${insertedCount}, updated=${updatedCount}, byCrop=${JSON.stringify(byCrop)}).`,
    );

    return {
      status: 'live',
      fetchedCount: totalFetched,
      insertedCount,
      updatedCount,
      byCrop,
      message:
        totalSynced > 0
          ? `Synced ${totalSynced} live AGMARKNET mandi price records (${insertedCount} new, ${updatedCount} updated).`
          : `Connected to data.gov.in (${totalFetched} records checked), no matching crop rates returned for today yet.`,
    };
  } catch (err) {
    lastSyncSucceeded = false;
    lastSyncStatus = 'unavailable';
    if (isTimeoutError(err)) {
      console.warn('AGMARKNET sync timed out; keeping saved database rates.');
      return {
        status: 'unavailable',
        fetchedCount: 0,
        insertedCount: 0,
        updatedCount: 0,
        message:
          'data.gov.in took too long to respond. Showing your saved rates instead — please try syncing again in a moment.',
      };
    }
    console.warn(
      'AGMARKNET live sync unavailable:',
      err instanceof Error ? err.message : String(err),
    );
    return {
      status: 'unavailable',
      fetchedCount: 0,
      insertedCount: 0,
      updatedCount: 0,
      message: 'Could not reach data.gov.in right now. Showing saved database rates instead.',
    };
  }
}

export async function syncLiveMarketPrices(options?: { force?: boolean }): Promise<SyncResult> {
  if (!isLiveFeedConfigured()) {
    lastSyncStatus = 'not_configured';
    lastSyncSucceeded = false;
    return {
      status: 'not_configured',
      fetchedCount: 0,
      insertedCount: 0,
      updatedCount: 0,
      message: 'DATA_GOV_API_KEY is not configured in server Secrets yet.',
    };
  }

  const now = Date.now();
  const cooldown = lastSyncSucceeded ? SYNC_COOLDOWN_MS : RETRY_COOLDOWN_MS;
  if (!options?.force && lastSyncAttemptAt > 0 && now - lastSyncAttemptAt < cooldown) {
    return {
      status: lastSyncStatus,
      fetchedCount: 0,
      insertedCount: 0,
      updatedCount: 0,
      message: 'Using recently synced live rates.',
    };
  }

  if (activeSyncPromise) return activeSyncPromise;
  activeSyncPromise = runSync().finally(() => {
    activeSyncPromise = null;
  });
  return activeSyncPromise;
}
