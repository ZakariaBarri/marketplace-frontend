/* ─────────────────────────────────────────────────────────────────────────────
   services/productService.js  — Real Laravel API service layer
───────────────────────────────────────────────────────────────────────────── */

import api, { rawGet } from "../api/client.js";
import { mapProduct }  from "../utils/mapProduct.js";

/* ── In-memory cache ── */
const LIST_TTL   = 5 * 60 * 1000;  // 5 minutes
const DETAIL_TTL = 10 * 60 * 1000; // 10 minutes

const listCache   = new Map();
const detailCache = new Map();

function listKey(page, filters) {
  return `${page}::${JSON.stringify({
    tab:          filters.tab          ?? "",
    search:       filters.search       ?? "",
    sellerId:     filters.sellerId     ?? "",
    category_id:  filters.category_id  ?? "",
    condition_id: filters.condition_id ?? "",
    size_id:      filters.size_id      ?? "",
    min_price:    filters.min_price    ?? "",
    max_price:    filters.max_price    ?? "",
  })}`;
}

function cacheGet(store, key, ttl) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > ttl) { store.delete(key); return null; }
  return entry.value;
}

function cacheSet(store, key, value) {
  store.set(key, { value, ts: Date.now() });
}

export function clearProductCache() {
  listCache.clear();
  detailCache.clear();
}

/* ── Pagination helpers ── */

const EMPTY_PAGINATION = {
  currentPage: 1, lastPage: 1, perPage: 15,
  total: 0, hasNext: false, hasPrev: false,
};

function scalar(value, fallback = 0) {
  if (Array.isArray(value)) return Number(value[0] ?? fallback);
  return Number(value ?? fallback);
}

function extractPagination(meta = {}) {
  const currentPage = scalar(meta.current_page, 1);
  const lastPage    = scalar(meta.last_page,    1);
  return {
    currentPage,
    lastPage,
    perPage:  scalar(meta.per_page, 15),
    total:    scalar(meta.total,    0),
    hasNext:  currentPage < lastPage,
    hasPrev:  currentPage > 1,
  };
}

/* ─────────────────────────────────────────────────────────────────────────────
   getProducts(page, filters)
   Uses rawGet from client.js — gets full paginated body { data[], meta{} }
───────────────────────────────────────────────────────────────────────────── */
export async function getProducts(page = 1, filters = {}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  if (filters.tab          && filters.tab !== "all") params.set("tab",          filters.tab);
  if (filters.search       && filters.search.trim()) params.set("search",       filters.search.trim());
  if (filters.sellerId)                              params.set("seller_id",    String(filters.sellerId));
  if (filters.category_id)                           params.set("category_id",  String(filters.category_id));
  if (filters.condition_id)                          params.set("condition_id", String(filters.condition_id));
  if (filters.size_id)                               params.set("size_id",      String(filters.size_id));
  if (filters.min_price !== "" && filters.min_price != null) params.set("min_price", String(filters.min_price));
  if (filters.max_price !== "" && filters.max_price != null) params.set("max_price", String(filters.max_price));

  const key    = listKey(page, filters);
  const cached = cacheGet(listCache, key, LIST_TTL);
  if (cached) return cached;

  const { data: body, error } = await rawGet(`/products?${params.toString()}`);

  if (error || !body) return { data: [], pagination: EMPTY_PAGINATION, error: error ?? "Empty response" };

  const rawItems       = Array.isArray(body.data) ? body.data : [];
  const paginationMeta = body.meta ?? {};
  const pagination     = rawItems.length ? extractPagination(paginationMeta) : EMPTY_PAGINATION;
  const products       = rawItems.map(mapProduct).filter(Boolean);

  if (products.length === 0) return { data: [], pagination, error: null };

  const result = { data: products, pagination, error: null };
  cacheSet(listCache, key, result);
  return result;
}

/* ─────────────────────────────────────────────────────────────────────────────
   getProductById(id)
───────────────────────────────────────────────────────────────────────────── */
export async function getProductById(id) {
  if (id == null || id === "") {
    return { data: null, error: "Product ID is required." };
  }

  const cached = cacheGet(detailCache, String(id), DETAIL_TTL);
  if (cached) return cached;

  const { data: raw, error } = await api.get(`/products/${id}`);

  if (error)  return { data: null, error };
  if (!raw)   return { data: null, error: "Product not found." };

  const rawItem = Array.isArray(raw?.data) ? raw.data[0] : raw;
  const product = mapProduct(rawItem);

  if (!product) return { data: null, error: "Received an unexpected product format." };

  const result = { data: product, error: null };
  cacheSet(detailCache, String(id), result);
  return result;
}
