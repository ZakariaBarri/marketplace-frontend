/* ─────────────────────────────────────────────────────────────────────────────
   utils/imageUtils.js  — Shared image handling helpers

   PLACEHOLDER   — Single source of truth for the fallback image URL.
                   Import this everywhere instead of hardcoding the string.

   resolveImage  — Returns the best image URL from any product shape:
                   { main_image, images[], img } → first valid URL | PLACEHOLDER

   onImgError    — <img onError> handler: swaps src to PLACEHOLDER on failure.
                   Use: <img onError={onImgError} ... />
───────────────────────────────────────────────────────────────────────────── */

export const PLACEHOLDER =
  "https://images.unsplash.com/photo-1523381294911-8d3cead13475?w=600&h=780&fit=crop&auto=format";

/**
 * Resolves the best cover image URL from any product object shape.
 * Tries in this priority order:
 *   1. item.images[].url  (entry with is_main = true — authoritative API flag)
 *   2. item.main_image    (API-provided cover URL fallback)
 *   3. item.images[0].url (first image when no flag is set)
 *   4. item.img           (mock / offline / legacy field — last resort)
 *   5. PLACEHOLDER
 *
 * @param {object} item  — product object (any shape)
 * @returns {string}     — always a non-empty URL
 */
export function resolveImage(item) {
  if (!item || typeof item !== "object") return PLACEHOLDER;

  return (
    item.images?.find((i) => i?.is_main && i?.url)?.url  // API: is_main flag (authoritative)
    ?? (item.main_image || null)                          // API: cover URL fallback
    ?? item.images?.[0]?.url                              // API: first image, no flag set
    ?? (item.img || null)                                 // mock/offline: legacy img field
    ?? PLACEHOLDER
  );
}

/**
 * Drop-in <img onError> handler.
 * Prevents infinite error loops by marking the element after one swap.
 *
 * Usage:
 *   <img src={src} onError={onImgError} alt="..." />
 *
 * @param {React.SyntheticEvent<HTMLImageElement>} e
 */
export function onImgError(e) {
  if (e.currentTarget.dataset.errored) return;   // prevent infinite loop
  e.currentTarget.dataset.errored = "1";
  e.currentTarget.src = PLACEHOLDER;
}
