import { useState } from "react";
import { submitReview } from "../../../api/orders";

/* ── StarRating — interactive star picker ───────────────────────────────── */
function StarRating({ value, onChange, disabled }) {
  const [hovered, setHovered] = useState(null);
  return (
    <div className="review-stars" aria-label="Note">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`review-star ${(hovered ?? value) >= star ? "is-active" : ""}`}
          onClick={() => !disabled && onChange(star)}
          onMouseEnter={() => !disabled && setHovered(star)}
          onMouseLeave={() => setHovered(null)}
          aria-label={`${star} étoile${star > 1 ? "s" : ""}`}
          disabled={disabled}
        >
          ★
        </button>
      ))}
    </div>
  );
}

/* ── ReviewPanel — form shown on delivered orders not yet reviewed ────────── */
export function ReviewPanel({ orderId, onSuccess }) {
  const [rating,    setRating]    = useState(0);
  const [comment,   setComment]   = useState("");
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit() {
    if (rating === 0) { setError("Veuillez sélectionner une note."); return; }
    setLoading(true);
    setError("");
    const { error: err } = await submitReview({
      order_id: orderId,
      rating,
      comment: comment.trim() || undefined,
    });
    setLoading(false);
    if (err) { setError(err); return; }
    setSubmitted(true);
    onSuccess?.({ rating, comment: comment.trim(), created_at: new Date().toISOString() });
  }

  if (submitted) {
    return (
      <div className="review-panel review-panel--done">
        <span className="review-panel__done-icon">⭐</span>
        <p className="review-panel__done-text">Merci pour votre avis !</p>
      </div>
    );
  }

  return (
    <div className="review-panel" onClick={(e) => e.stopPropagation()}>
      <p className="review-panel__title">Évaluer cette transaction</p>
      <StarRating value={rating} onChange={setRating} disabled={loading} />
      <textarea
        className="review-panel__textarea"
        placeholder="Laisser un commentaire (facultatif)…"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={1000}
        rows={3}
        disabled={loading}
      />
      {error && <p className="review-panel__error" role="alert">{error}</p>}
      <button className="review-panel__submit" onClick={handleSubmit} disabled={loading}>
        {loading ? "Envoi…" : "Envoyer l'avis"}
      </button>
    </div>
  );
}

/* ── ReviewDisplay — read-only review card ──────────────────────────────── */
export function ReviewDisplay({ review }) {
  if (!review) return null;

  const dateStr = review.created_at
    ? new Date(review.created_at).toLocaleDateString("fr-FR", {
        month: "short", day: "numeric", year: "numeric",
      })
    : "";

  return (
    <div className="review-display" aria-label="Votre avis">
      <div className="review-display__header">
        <div className="review-display__stars" aria-label={`${review.rating} sur 5 étoiles`}>
          {[1, 2, 3, 4, 5].map((s) => (
            <span
              key={s}
              className={`review-display__star ${s <= review.rating ? "is-filled" : ""}`}
              aria-hidden="true"
            >
              ★
            </span>
          ))}
        </div>
        <span className="review-display__badge">Votre avis</span>
      </div>
      {review.comment && <p className="review-display__comment">{review.comment}</p>}
      {dateStr        && <p className="review-display__date">Reviewed on {dateStr}</p>}
    </div>
  );
}
