/**
 * Lightweight in-memory stale-while-revalidate & in-flight deduplication cache.
 * Replaces synchronous main-thread JSON.stringify/parse localStorage caching for large datasets.
 */

const cacheStore = new Map(); // key -> { value, expiresAt }
const inflightRequests = new Map(); // key -> Promise

export function getCachedValue(key) {
  const entry = cacheStore.get(key);
  if (!entry) return undefined;
  return entry.value;
}

export function setCachedValue(key, value, ttlMs = 30000) {
  cacheStore.set(key, {
    value,
    expiresAt: Date.now() + ttlMs
  });
  return value;
}

export async function cachedFetch(key, fetcher, { ttlMs = 20000, force = false } = {}) {
  const existing = cacheStore.get(key);
  const now = Date.now();

  if (!force && existing && existing.expiresAt > now) {
    return existing.value;
  }

  if (inflightRequests.has(key)) {
    return inflightRequests.get(key);
  }

  const requestPromise = Promise.resolve()
    .then(() => fetcher())
    .then((data) => {
      setCachedValue(key, data, ttlMs);
      inflightRequests.delete(key);
      return data;
    })
    .catch((err) => {
      inflightRequests.delete(key);
      throw err;
    });

  inflightRequests.set(key, requestPromise);
  return requestPromise;
}

export function invalidateCache(keyOrPrefix) {
  if (!keyOrPrefix) return;
  for (const key of cacheStore.keys()) {
    if (key === keyOrPrefix || key.startsWith(keyOrPrefix)) {
      cacheStore.delete(key);
    }
  }
}

export function clearAllCache() {
  cacheStore.clear();
  inflightRequests.clear();
}
