import "./SkeletonCard.css";

/* ─────────────────────────────────────────────────────────────────────────────
   SkeletonCard
   Animated placeholder shown while listings are loading.
   Uses the global .skeleton shimmer class from globals.css.
───────────────────────────────────────────────────────────────────────────── */

function SkeletonCard() {
  return (
    <div className="card--skeleton">
      {/* Mimics the card__img-wrap aspect ratio */}
      <div className="card__img-wrap">
        <div className="skel-img skeleton" />
      </div>

      <div style={{ padding: "12px" }}>
        <div className="skeleton skel-price" />
        <div className="skeleton skel-line" style={{ width: "70%" }} />
        <div className="skeleton skel-line" style={{ width: "45%", marginTop: "8px" }} />
      </div>
    </div>
  );
}

export default SkeletonCard;
