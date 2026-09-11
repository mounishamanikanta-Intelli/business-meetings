/**
 * Simple in-memory TTL cache for server-side data fetching.
 * Replaces Redis for read-heavy, rarely-changing Strapi data.
 * Cache lives in the Next.js server process — resets on redeploy.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const store = new Map<string, CacheEntry<any>>();

export function cacheGet<T>(key: string): T | null {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.value as T;
}

export function cacheSet<T>(key: string, value: T, ttlSeconds: number): void {
  store.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export function cacheDel(key: string): void {
  store.delete(key);
}

/**
 * Fetch with cache. Runs fetcher() on miss, caches result for ttlSeconds.
 * Usage: const data = await withCache('site-settings', 300, () => fetchFromStrapi());
 */
export async function withCache<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const cached = cacheGet<T>(key);
  if (cached !== null) return cached;

  const value = await fetcher();
  if (value !== null && value !== undefined) {
    cacheSet(key, value, ttlSeconds);
  }
  return value;
}
