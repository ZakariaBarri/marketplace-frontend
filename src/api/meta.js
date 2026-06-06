/* ─────────────────────────────────────────────────────────────────────────────
   api/meta.js — Categories, Conditions, Sizes
   ─ Module-level cache: fetched once per session, never re-fetched
   ─ Request deduplication: concurrent callers share one in-flight fetch
   ─ Cache TTL: 30 minutes (these lists almost never change)
───────────────────────────────────────────────────────────────────────────── */

import { api } from "./client";

const META_TTL = 30 * 60 * 1000; // 30 minutes

/* ── Generic cached fetcher ─────────────────────────────────────────────── */

const _cache    = {};   // { [key]: { data, ts } }
const _inflight = {};   // { [key]: Promise }

async function fetchMeta(key, path) {
  // Cache hit
  const entry = _cache[key];
  if (entry && Date.now() - entry.ts < META_TTL) {
    return { data: entry.data, error: null };
  }

  // Deduplicate concurrent callers
  if (_inflight[key]) return _inflight[key];

  _inflight[key] = api.get(path)
    .then(({ data, error }) => {
      if (!error && Array.isArray(data)) {
        _cache[key] = { data, ts: Date.now() };
      }
      return { data: Array.isArray(data) ? data : null, error: error ?? null };
    })
    .finally(() => { delete _inflight[key]; });

  return _inflight[key];
}

/* ── Public API ─────────────────────────────────────────────────────────── */

export const getCategories = () => fetchMeta("categories", "/categories");
export const getConditions = () => fetchMeta("conditions", "/conditions");
export const getSizes      = () => fetchMeta("sizes",      "/sizes");

/** Force a fresh fetch on next call (e.g. after admin updates a category) */
export function clearMetaCache(key) {
  if (key) {
    delete _cache[key];
  } else {
    Object.keys(_cache).forEach((k) => delete _cache[k]);
  }
}
