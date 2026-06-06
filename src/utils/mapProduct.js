/* ─────────────────────────────────────────────────────────────────────────────
   utils/mapProduct.js — Normalises a raw Laravel API product response
   into the consistent UI shape used throughout the app.

   Laravel shape (after envelope unwrap):
   {
     id, title, description, price (string), status ("available"|"sold"),
     condition: { id, name },
     category:  { id, name },
     seller:    { id, name, email, ... },
     images:    [{ id, url, is_main }, ...],
     main_image: "https://...",
     size, tab, likes_count, created_at
   }
───────────────────────────────────────────────────────────────────────────── */

import { PLACEHOLDER } from "./imageUtils.js";

/**
 * Maps a raw product object to the normalised UI shape.
 * Returns null for invalid input so callers can safely filter().
 *
 * @param {object} raw — product from Laravel API (any shape)
 * @returns {object|null}
 */
export function mapProduct(raw) {
  if (!raw || typeof raw !== "object") return null;

  /* ── Seller ── */
  const s = raw.seller ?? raw.user ?? {};
  const sellerName = s.name ?? s.username ?? "seller";
  const initials =
    (s.initials ?? sellerName)
      .trim()
      .split(/[\s._-]+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "??";

  const seller = {
    id:           s.id       ?? "unknown",
    name:         sellerName,
    initials,
    color:        s.color    ?? s.avatar_color ?? "#e8d5c4",
    email:        s.email    ?? "",
    rating:       parseFloat(s.seller_rating_avg || 0),
    reviewsCount: s.seller_rating_count || 0,
  };

  /* ── Cover image ──
     Priority matches resolveImage():
       1. images[] entry with is_main = true  (authoritative API flag)
       2. main_image field                    (API cover URL fallback)
       3. images[0].url                       (first image, no flag set)
       4. PLACEHOLDER
  ── */
  const images = Array.isArray(raw.images) ? raw.images : [];
  const mainImageUrl =
    images.find((i) => i?.is_main && i?.url)?.url
    ?? (raw.main_image || null)
    ?? images[0]?.url
    ?? PLACEHOLDER;

  /* ── Condition & Category (can be object or string) ── */
  const condition    = raw.condition?.name  ?? raw.condition  ?? "Bon état";
  const condition_id = raw.condition?.id    ?? raw.condition_id ?? null;
  const category     = raw.category?.name   ?? raw.category   ?? "";
  const category_id  = raw.category?.id     ?? raw.category_id ?? null;

  return {
    id:           raw.id,
    title:        raw.title        ?? "Sans titre",
    description:  raw.description  ?? "",
    price:        parseFloat(raw.price) || 0,  // API returns price as string
    condition,
    condition_id,
    category,
    category_id,
    size:         raw.size?.name   ?? raw.size ?? "",
    size_id:      raw.size?.id     ?? raw.size_id ?? null,
    status:       raw.status       ?? "available",   // "available" | "sold"
    tab:          raw.tab          ?? "new",
    likes:        raw.likes        ?? raw.likes_count ?? 0,
    orders_count: raw.orders_count ?? 0,
    img:          mainImageUrl,
    main_image:   raw.main_image ?? null,
    images,
    user_id:      s.id ?? null,
    seller,
    _source:      "api",
    createdAt:    raw.created_at   ?? new Date().toISOString(),
  };
}
