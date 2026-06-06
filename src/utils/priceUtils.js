/* ─────────────────────────────────────────────────────────────────────────────
   utils/priceUtils.js — Price formatting helpers (Moroccan Dirham)
───────────────────────────────────────────────────────────────────────────── */

/** Currency label shown in the UI */
export const CURRENCY      = "MAD";
export const CURRENCY_CODE = "MAD";

/**
 * Formats a price value to a string with 2 decimal places.
 * @param {number|string|null|undefined} value
 * @returns {string}  e.g. "38.00"
 */
export function formatPrice(value) {
  const n = typeof value === "number" ? value : parseFloat(value || 0);
  return (isNaN(n) ? 0 : n).toFixed(2);
}

/**
 * Returns a full formatted price string with currency.
 * e.g.  "38.00 MAD"
 */
export function formatPriceMAD(value) {
  return `${formatPrice(value)} ${CURRENCY}`;
}
