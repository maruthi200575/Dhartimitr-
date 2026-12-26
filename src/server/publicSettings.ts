import { inArray } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { platformSettings } from '../db/schema.ts';
import type { PublicPageSettings } from '../types/dartimitr.ts';

export const DEFAULT_PUBLIC_SETTINGS: PublicPageSettings = {
  publicAccessEnabled: true,
  showCrops: true,
  showAiScan: true,
  showMarketPrices: true,
  showWeather: true,
  showServices: true,
  showSchemes: true,
  allowPublicRegistration: true,
  announcement: '',
  supportPhone: '1800-180-1551',
  supportEmail: 'support@dartimitr.gov.in',
};

const SETTING_KEYS = [
  'public_access_enabled',
  'public_show_crops',
  'public_show_ai_scan',
  'public_show_market_prices',
  'public_show_weather',
  'public_show_services',
  'public_show_schemes',
  'public_allow_registration',
  'public_announcement',
  'public_support_phone',
  'public_support_email',
] as const;

function parseBool(val: string | undefined, fallback: boolean): boolean {
  if (val === undefined) return fallback;
  return val.toLowerCase() === 'true';
}

export async function getPublicPageSettings(): Promise<PublicPageSettings> {
  try {
    const rows = await db
      .select({ key: platformSettings.key, value: platformSettings.value })
      .from(platformSettings)
      .where(inArray(platformSettings.key, [...SETTING_KEYS]));

    const map = new Map(rows.map((r) => [r.key, r.value]));
    return {
      publicAccessEnabled: parseBool(
        map.get('public_access_enabled'),
        DEFAULT_PUBLIC_SETTINGS.publicAccessEnabled,
      ),
      showCrops: parseBool(map.get('public_show_crops'), DEFAULT_PUBLIC_SETTINGS.showCrops),
      showAiScan: parseBool(map.get('public_show_ai_scan'), DEFAULT_PUBLIC_SETTINGS.showAiScan),
      showMarketPrices: parseBool(
        map.get('public_show_market_prices'),
        DEFAULT_PUBLIC_SETTINGS.showMarketPrices,
      ),
      showWeather: parseBool(map.get('public_show_weather'), DEFAULT_PUBLIC_SETTINGS.showWeather),
      showServices: parseBool(
        map.get('public_show_services'),
        DEFAULT_PUBLIC_SETTINGS.showServices,
      ),
      showSchemes: parseBool(map.get('public_show_schemes'), DEFAULT_PUBLIC_SETTINGS.showSchemes),
      allowPublicRegistration: parseBool(
        map.get('public_allow_registration'),
        DEFAULT_PUBLIC_SETTINGS.allowPublicRegistration,
      ),
      announcement: map.get('public_announcement') ?? DEFAULT_PUBLIC_SETTINGS.announcement,
      supportPhone: map.get('public_support_phone') ?? DEFAULT_PUBLIC_SETTINGS.supportPhone,
      supportEmail: map.get('public_support_email') ?? DEFAULT_PUBLIC_SETTINGS.supportEmail,
    };
  } catch (error) {
    console.error('Failed to read public settings, using defaults:', error);
    return { ...DEFAULT_PUBLIC_SETTINGS };
  }
}

export async function savePublicPageSettings(
  next: PublicPageSettings,
): Promise<PublicPageSettings> {
  const entries: Array<{ key: string; value: string; description: string }> = [
    {
      key: 'public_access_enabled',
      value: String(next.publicAccessEnabled),
      description: 'Master switch for no-login public homepage access',
    },
    {
      key: 'public_show_crops',
      value: String(next.showCrops),
      description: 'Show 6 Implemented Crops section on public page',
    },
    {
      key: 'public_show_ai_scan',
      value: String(next.showAiScan),
      description: 'Enable AI Disease Scanner on public page',
    },
    {
      key: 'public_show_market_prices',
      value: String(next.showMarketPrices),
      description: 'Show Mandi Market Prices section on public page',
    },
    {
      key: 'public_show_weather',
      value: String(next.showWeather),
      description: 'Show Weather & Advisory section on public page',
    },
    {
      key: 'public_show_services',
      value: String(next.showServices),
      description: 'Show Agri Services section on public page',
    },
    {
      key: 'public_show_schemes',
      value: String(next.showSchemes),
      description: 'Show Official Government Schemes on public page',
    },
    {
      key: 'public_allow_registration',
      value: String(next.allowPublicRegistration),
      description: 'Allow new Farmer and Service Provider registrations',
    },
    {
      key: 'public_announcement',
      value: next.announcement.trim().slice(0, 300),
      description: 'Optional announcement banner on public page',
    },
    {
      key: 'public_support_phone',
      value: (next.supportPhone ?? DEFAULT_PUBLIC_SETTINGS.supportPhone ?? '').trim().slice(0, 60),
      description: 'Public helpline number shown in footer',
    },
    {
      key: 'public_support_email',
      value: (next.supportEmail ?? DEFAULT_PUBLIC_SETTINGS.supportEmail ?? '').trim().slice(0, 120),
      description: 'Public support email shown in footer',
    },
  ];

  for (const entry of entries) {
    await db
      .insert(platformSettings)
      .values({
        key: entry.key,
        value: entry.value,
        description: entry.description,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: platformSettings.key,
        set: {
          value: entry.value,
          description: entry.description,
          updatedAt: new Date(),
        },
      });
  }

  return getPublicPageSettings();
}
