/* ─────────────────────────────────────────────────────────────────────────────
   hooks/useCategories.js
   Fetches categories from GET /api/categories on first mount.
   Caches result in module memory — subsequent mounts are instant.
   Returns: { categories, loading, error }
───────────────────────────────────────────────────────────────────────────── */

import { useState, useEffect } from "react";
import { getCategories } from "../api/meta";

// Module-level cache — shared across all hook instances
let _cache   = null;   // Array<{id, name}> once loaded
let _promise = null;   // In-flight request dedup

export function useCategories() {
  const [categories, setCategories] = useState(_cache ?? []);
  const [loading,    setLoading]    = useState(_cache === null);
  const [error,      setError]      = useState(null);

  useEffect(() => {
    // Already cached — nothing to do
    if (_cache !== null) {
      setCategories(_cache);
      setLoading(false);
      return;
    }

    let cancelled = false;

    // Deduplicate concurrent calls
    if (!_promise) {
      _promise = getCategories();
    }

    _promise.then(({ data, error: err }) => {
      _promise = null;
      if (cancelled) return;

      if (err || !Array.isArray(data)) {
        setError(err || "Échec du chargement des catégories");
      } else {
        _cache = data;
        setCategories(data);
      }
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, []);

  return { categories, loading, error };
}

/** Call this to force a fresh fetch (e.g. after admin changes) */
export function clearCategoriesCache() {
  _cache   = null;
  _promise = null;
}
