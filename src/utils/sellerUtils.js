/* ─────────────────────────────────────────────────────────────────────────────
   utils/sellerUtils.js — Safe seller field extraction helpers

   getSeller(item) → normalised { name, initials, color, rating, reviewsCount }
───────────────────────────────────────────────────────────────────────────── */

const DEFAULT_COLOR = "#e8d5c4";

/**
 * Extracts seller display fields from any product object with safe fallbacks.
 *
 * @param {object} item — product object with optional .seller
 * @returns {{ name: string, initials: string, color: string, rating: number, reviewsCount: number }}
 */
export function getSeller(item) {
  const s    = item?.seller ?? {};
  const name = s.name ?? "unknown";
  return {
    name,
    initials:     s.initials ?? name.slice(0, 2).toUpperCase(),
    color:        s.color    ?? DEFAULT_COLOR,
    rating:       s.rating        ?? 0,
    reviewsCount: s.reviewsCount  ?? 0,
  };
}
