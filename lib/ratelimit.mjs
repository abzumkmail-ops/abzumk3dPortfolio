// Simple sliding-window rate limiter stored in the D1 database (good enough for a
// small shop; not perfectly atomic under heavy concurrency).
import { store, STORES } from "./store.mjs";

/** Returns { ok: true } or { ok: false, retryAfter } and records the hit when ok. */
export async function hit(key, { limit, windowMs }) {
  const s = store(STORES.ratelimit);
  const now = Date.now();
  const prev = (await s.get(key, { type: "json" })) || { hits: [] };
  const hits = (Array.isArray(prev.hits) ? prev.hits : []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    return { ok: false, retryAfter: Math.max(1, Math.ceil((windowMs - (now - hits[0])) / 1000)) };
  }
  hits.push(now);
  await s.setJSON(key, { hits });
  return { ok: true };
}

/** Like hit() but only reads: is this key currently over its limit? */
export async function blocked(key, { limit, windowMs }) {
  const s = store(STORES.ratelimit);
  const now = Date.now();
  const prev = (await s.get(key, { type: "json" })) || { hits: [] };
  const hits = (Array.isArray(prev.hits) ? prev.hits : []).filter((t) => now - t < windowMs);
  return hits.length >= limit ? Math.max(1, Math.ceil((windowMs - (now - hits[0])) / 1000)) : 0;
}
