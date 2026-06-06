import { memo, useMemo, useId } from "react";
import "./Rating.css";

/* ─────────────────────────────────────────────────────────────────────────────
   Rating  — reusable star-rating display component (optimized with memo)

   Props:
     rating  (number)  — numeric score, e.g. 3.7   (default: 0)
     count   (number)  — total review count         (default: 0)

   Star logic:
     • Round rating to nearest 0.5 for half-star support
     • rating 3.7 → rounds to 3.5 → ⭐⭐⭐½☆
     • rating 3.8 → rounds to 4.0 → ⭐⭐⭐⭐☆
     • Max 5 stars, min 0

   Variants (via size prop):
     "sm"  — used in ProductCard  (10px stars)
     "md"  — default, used in ProductDetails (13px stars)
     "lg"  — used standalone / seller profile (16px stars)

   Performance:
     • Wrapped in memo() to prevent re-renders when props don't change
     • Star generation memoized with useMemo
───────────────────────────────────────────────────────────────────────────── */

const TOTAL = 5;

/**
 * Round to nearest 0.5 — the simplest half-star approach.
 * 3.7 → 3.5 | 3.8 → 4.0 | 4.0 → 4.0
 */
function roundHalf(value) {
  return Math.round(value * 2) / 2;
}

/**
 * Build an array of 5 star descriptors from a clamped, rounded rating.
 * Returns: Array<"full" | "half" | "empty">
 */
function buildStars(rating) {
  const safe    = Math.min(TOTAL, Math.max(0, rating));
  const rounded = roundHalf(safe);

  return Array.from({ length: TOTAL }, (_, i) => {
    if (rounded >= i + 1)       return "full";
    if (rounded >= i + 0.5)     return "half";
    return "empty";
  });
}

/* ── Individual star SVG ── */
function Star({ type, size, gradientId }) {
  const POINTS = "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2";
  const id = gradientId;

  return (
    <svg
      className={`rating__star rating__star--${type}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      {type === "half" && (
        <defs>
          <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
            <stop offset="50%" stopColor="currentColor" />
            <stop offset="50%" stopColor="transparent" />
          </linearGradient>
        </defs>
      )}
      <polygon
        points={POINTS}
        fill={
          type === "full"  ? "currentColor" :
          type === "half"  ? `url(#${id})` :
          "none"
        }
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ── Size map ── */
const SIZE_PX = { sm: 10, md: 13, lg: 16 };

/* ── Main component ── */
function Rating({ rating = 0, count = 0, size = "md" }) {
  const px      = SIZE_PX[size] ?? SIZE_PX.md;
  const hasData = count > 0;

  /* ── Edge case: no reviews yet ──────────────────────────────────────────
     When count === 0:
       ✅ Show "Nouveau vendeur" — neutral, subtle, non-misleading
       ❌ Never show 0 stars or "0.0 rating" — confusing and negative
  ───────────────────────────────────────────────────────────────────────── */
  if (!hasData) {
    return (
      <span
        className={`rating rating--${size} rating--new`}
        aria-label="Nouveau vendeur — aucun avis"
        title="Nouveau vendeur — aucun avis"
      >
        <span className="rating__new-label">Nouveau vendeur</span>
      </span>
    );
  }

  /* ── Normal path: has at least 1 review ── */
  // Stable ID for SVG gradient — generated once per component instance, never on re-render
  const uid = useId();
  const gradientId = `rating-half-${uid.replace(/:/g, "")}`;

  // Memoize star generation to avoid recalculation on every render
  const stars = useMemo(() => buildStars(rating), [rating]);
  const rounded = useMemo(() => roundHalf(Math.min(TOTAL, Math.max(0, rating))), [rating]);
  const ariaLabel = `${rounded.toFixed(1)} sur 5 étoiles — ${count} avis`;

  return (
    <span
      className={`rating rating--${size}`}
      aria-label={ariaLabel}
      title={ariaLabel}
      role="img"
    >
      {/* Stars — only rendered when there are real reviews */}
      <span className="rating__stars" aria-hidden="true">
        {stars.map((type, i) => (
          <Star key={i} type={type} size={px} gradientId={gradientId} />
        ))}
      </span>

      {/* Score + count */}
      <span className="rating__meta">
        <span className="rating__score">{rounded.toFixed(1)}</span>
        <span className="rating__count">({count})</span>
      </span>
    </span>
  );
}

// Wrap in memo to prevent re-renders when props don't change
export default memo(Rating);
