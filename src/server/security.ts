import crypto from 'crypto';
import { promisify } from 'util';

const scryptAsync = promisify(crypto.scrypt);
const KEY_LENGTH = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  return `${salt}:${derived.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function createSessionToken(): string {
  return `dm_${crypto.randomBytes(32).toString('base64url')}`;
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function isSafeUrl(raw: string | undefined | null): boolean {
  const value = (raw ?? '').trim();
  if (!value) return true;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const RASTER_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/i;

export function isSafeImageUrl(raw: string | undefined | null): boolean {
  const value = normalizeImageUrl(raw);
  if (!value) return true;
  if (value.startsWith('data:')) {
    if (value.length > 3_000_000) return false;
    return RASTER_DATA_URL_RE.test(value);
  }
  if (value.length > 2048) return false;
  return isSafeUrl(value);
}

export function normalizeImageUrl(raw: string | undefined | null): string {
  const value = (raw ?? '').trim();
  if (!value) return '';
  if (value.startsWith('data:') || (value.startsWith('/') && !value.startsWith('//'))) {
    return value;
  }
  try {
    const parsed = new URL(value);
    if (
      parsed.hostname.includes('google.') &&
      parsed.pathname === '/imgres' &&
      parsed.searchParams.has('imgurl')
    ) {
      const inner = (parsed.searchParams.get('imgurl') || '').trim();
      const innerUrl = new URL(inner);
      if (innerUrl.protocol === 'https:' || innerUrl.protocol === 'http:') {
        return innerUrl.toString();
      }
    }
    return value;
  } catch {
    return value;
  }
}

export function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, '').slice(-10);
}

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  return (key: string): boolean => {
    const now = Date.now();
    // Periodic light cleanup so map cannot grow unbounded
    if (buckets.size > 500) {
      for (const [k, v] of buckets.entries()) {
        if (v.resetAt <= now) buckets.delete(k);
      }
    }
    const entry = buckets.get(key);
    if (!entry || entry.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (entry.count >= maxRequests) return false;
    entry.count += 1;
    return true;
  };
}
