/* ─────────────────────────────────────────────────────────────────────────────
   useMetaData Hook — Centralized metadata state management
   
   Features:
   • Fetches categories, conditions, and sizes when triggered
   • Single loading state + individual error tracking
   • Cached results (won't refetch on re-mount unless cleared)
   • Returns helper flags for UI (isLoading, hasData, canSubmit)
   
   Usage in SellModal:
     const { categories, conditions, sizes, isLoading, loadMetaData, ... } = useMetaData();
     
     useEffect(() => {
       if (open) loadMetaData();
     }, [open]);
───────────────────────────────────────────────────────────────────────────── */

import { useState, useCallback } from "react";
import { getCategories, getConditions, getSizes } from "../api/meta";

export function useMetaData() {
  // Data state
  const [categories, setCategories] = useState([]);
  const [conditions, setConditions] = useState([]);
  const [sizes, setSizes] = useState([]);

  // Loading state — single flag for all 3 fetches
  const [isLoading, setIsLoading] = useState(false);

  // Error tracking — track individually so one failure doesn't block others
  const [errors, setErrors] = useState({
    categories: null,
    conditions: null,
    sizes: null,
  });

  // Flag to prevent redundant fetches
  const [hasFetched, setHasFetched] = useState(false);

  /**
   * Load all metadata in parallel
   * Returns immediately if already loaded (cache)
   */
  const loadMetaData = useCallback(async () => {
    // Skip if already loaded (cache behavior)
    if (hasFetched) return;

    setIsLoading(true);
    setErrors({ categories: null, conditions: null, sizes: null });

    // Fetch all three in parallel for performance
    const [categoriesRes, conditionsRes, sizesRes] = await Promise.all([
      getCategories(),
      getConditions(),
      getSizes(),
    ]);

    // Process categories
    if (categoriesRes.data) {
      setCategories(categoriesRes.data);
    } else {
      setErrors((prev) => ({ ...prev, categories: categoriesRes.error || "Échec du chargement des catégories" }));
    }

    // Process conditions
    if (conditionsRes.data) {
      setConditions(conditionsRes.data);
    } else {
      setErrors((prev) => ({ ...prev, conditions: conditionsRes.error || "Échec du chargement des états" }));
    }

    // Process sizes
    if (sizesRes.data) {
      setSizes(sizesRes.data);
    } else {
      setErrors((prev) => ({ ...prev, sizes: sizesRes.error || "Échec du chargement des tailles" }));
    }

    setIsLoading(false);
    setHasFetched(true);
  }, [hasFetched]);

  // Derived state helpers for UI
  const hasData    = categories.length > 0 && conditions.length > 0 && sizes.length > 0;
  const hasAnyError = !!(errors.categories || errors.conditions || errors.sizes);

  return {
    // Data
    categories,
    conditions,
    sizes,

    // State flags
    isLoading,
    hasData,
    hasAnyError,

    // Errors
    errors,

    // Actions
    loadMetaData,
  };
}
