import "server-only";
import { redis } from "@/app/lib/redisClient";
import { cacheGet, cacheSet, cacheDel } from "@/app/lib/memoryCache";

// L1: in-process memory — 60 s warm window after a Redis hit
const L1_TTL = 60;

async function rGet<T>(key: string): Promise<T | null> {
  if (!redis?.isOpen) return null;
  try {
    const raw = await redis.get(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function rSet<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
  if (!redis?.isOpen) return;
  try {
    await redis.set(key, JSON.stringify(value), { EX: ttlSeconds });
  } catch {
    // Redis write failure is non-fatal — memory cache still serves requests
  }
}

async function rDel(key: string): Promise<void> {
  if (!redis?.isOpen) return;
  try {
    await redis.del(key);
  } catch {}
}

/**
 * Two-layer cache: L1 memory (60 s) → L2 Redis (ttlSeconds) → fetcher().
 *
 * Hit hierarchy:
 *   1. Memory hit  → return immediately, no Redis round-trip
 *   2. Redis hit   → warm memory, return
 *   3. Miss        → call fetcher(), write both layers
 *
 * Falls back to fetcher() transparently if Redis is down.
 */
export async function withRedisCache<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  // L1 — memory
  const mem = cacheGet<T>(key);
  if (mem !== null) return mem;

  // L2 — Redis
  const cached = await rGet<T>(key);
  if (cached !== null) {
    cacheSet(key, cached, L1_TTL);
    return cached;
  }

  // Origin
  const value = await fetcher();
  if (value !== null && value !== undefined) {
    cacheSet(key, value, L1_TTL);
    await rSet(key, value, ttlSeconds);
  }
  return value;
}

/**
 * Bust both layers for a given key.
 */
export async function invalidateCache(key: string): Promise<void> {
  cacheDel(key);
  await rDel(key);
}

/**
 * Bust multiple keys at once (used by the clear-cache API route).
 */
export async function invalidateCacheKeys(keys: string[]): Promise<void> {
  await Promise.all(keys.map(invalidateCache));
}

// ── Canonical cache keys ──────────────────────────────────────────────────────
export const CACHE_KEYS = {
  siteSettings:          `${process.env.STRAPI_URL}/site-settings`,
  venueSettings:         `${process.env.STRAPI_URL}/venue-settings`,
  brochureSettings:      `${process.env.STRAPI_URL}/brochure-settings`,
  conferenceAwards:      `${process.env.STRAPI_URL}/conference-awards`,
  aboutUs:               `${process.env.STRAPI_URL}/about-us`,
  mediaPartners:         `${process.env.STRAPI_URL}/media-partners`,
  organizingCommittee:   `${process.env.STRAPI_URL}/organizing-committee`,
  speakers:              `${process.env.STRAPI_URL}/speakers`,
  scientificProgram:     `${process.env.STRAPI_URL}/scientific-program`,
  sponsorshipTiers:      `${process.env.STRAPI_URL}/sponsorship-tiers`,
  cancellationPolicy:    `${process.env.STRAPI_URL}/cancellation-policy`,
  participationBenefits: `${process.env.STRAPI_URL}/participation-benefits`,
  speakerGuidelines:     `${process.env.STRAPI_URL}/speaker-guidelines`,
} as const;