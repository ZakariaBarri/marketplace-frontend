/* ─────────────────────────────────────────────────────────────────────────────
   hooks/useProducts.js — pagination + load more only (no observer here)
   The IntersectionObserver lives in Feed.jsx where the DOM is guaranteed.
───────────────────────────────────────────────────────────────────────────── */

import { useState, useEffect, useCallback, useRef } from "react";
import { getProducts } from "../services/productService.js";

const DEFAULT_PAGINATION = {
  currentPage: 1, lastPage: 1, perPage: 15,
  total: 0, hasNext: false, hasPrev: false,
};

export function useProducts(filters = {}, options = {}) {
  const [products,    setProducts]    = useState([]);
  const [pagination,  setPagination]  = useState(DEFAULT_PAGINATION);
  const [loading,     setLoading]     = useState(!options.skip);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error,       setError]       = useState("");

  const filtersRef    = useRef(filters);
  const mountedRef    = useRef(true);
  const isFetchingRef = useRef(false);
  const paginationRef = useRef(DEFAULT_PAGINATION);

  filtersRef.current    = filters;
  paginationRef.current = pagination;

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // ── loadMore — stable ref via paginationRef, safe to call from observer
  const loadMore = useCallback(async () => {
    const pg = paginationRef.current;
    if (isFetchingRef.current || !pg.hasNext) return;

    const nextPage = pg.currentPage + 1;
    isFetchingRef.current = true;
    setLoadingMore(true);

    const { data, pagination: meta, error: err } =
      await getProducts(nextPage, filtersRef.current);

    if (!mountedRef.current) { isFetchingRef.current = false; return; }

    if (err) {
      setError(err);
    } else {
      setProducts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        return [...prev, ...data.filter((p) => !existingIds.has(p.id))];
      });
      setPagination(meta);
    }

    setLoadingMore(false);
    isFetchingRef.current = false;
  }, []); // stable — reads from refs

  // ── fetchPage1
  const fetchPage1 = useCallback(async (activeFilters) => {
    if (options.skip || isFetchingRef.current) return;

    isFetchingRef.current = true;
    setLoading(true);
    setError("");
    setProducts([]);
    setPagination(DEFAULT_PAGINATION);

    const { data, pagination: meta, error: err } =
      await getProducts(1, activeFilters);

    if (!mountedRef.current) { isFetchingRef.current = false; return; }

    if (err) { setError(err); }
    else     { setProducts(data); setPagination(meta); }

    setLoading(false);
    isFetchingRef.current = false;
  }, [options.skip]);

  useEffect(() => {
    fetchPage1(filters);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filters.tab, filters.search, filters.sellerId,
    filters.category_id, filters.condition_id,
    filters.size_id, filters.min_price, filters.max_price,
  ]);

  const reload = useCallback(() => {
    isFetchingRef.current = false;
    fetchPage1(filtersRef.current);
  }, [fetchPage1]);

  return { products, loading, loadingMore, error, pagination, loadMore, reload };
}
