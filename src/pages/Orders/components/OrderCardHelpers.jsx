/* ─────────────────────────────────────────────────────────────────────────────
   Small presentational components used inside OrderCard.
   Kept in one file because each is < 25 lines and they are tightly related.
───────────────────────────────────────────────────────────────────────────── */

/* ── ActionHint ─────────────────────────────────────────────────────────── */
export function ActionHint({ status, isSaleView }) {
  if (status === "delivered") {
    return (
      <p className="order-card__delivered-note">
        {isSaleView ? "🎉 Vente terminée — bravo !" : "✓ Livré — profitez-en !"}
      </p>
    );
  }
  if (status === "shipped"  && !isSaleView) return <p className="order-card__shipped-hint">📦 Votre article est en route.</p>;
  if (status === "pending"  &&  isSaleView) return <p className="order-card__pending-hint">⏳ En attente d'acceptation.</p>;
  if (status === "accepted" &&  isSaleView) return <p className="order-card__pending-hint">📦 Emballez et expédiez cette commande.</p>;
  if (status === "accepted" && !isSaleView) return <p className="order-card__shipped-hint">✓ Le vendeur a accepté votre commande.</p>;
  return null;
}

/* ── AddressBadge ────────────────────────────────────────────────────────── */
export function AddressBadge({ address }) {
  if (!address) return null;
  return (
    <div className="order-card__address">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
          stroke="currentColor" strokeWidth="2" strokeLinejoin="round"
        />
        <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="2" />
      </svg>
      <span>{address.city}</span>
      <span className="order-card__address-sep">·</span>
      <span>{address.address}</span>
      {address.contact_phone && (
        <>
          <span className="order-card__address-sep">·</span>
          <span>{address.contact_phone}</span>
        </>
      )}
    </div>
  );
}

/* ── ConfirmPanel ────────────────────────────────────────────────────────── */
export function ConfirmPanel({ message, confirmLabel, confirmCls, onConfirm, onCancel, loading, error }) {
  return (
    <div className="order-cancel-confirm" onClick={(e) => e.stopPropagation()}>
      <p className="order-cancel-confirm__text">{message}</p>
      {error && <p className="order-cancel-confirm__error" role="alert">{error}</p>}
      <div className="order-cancel-confirm__btns">
        <button
          className={`order-cancel-confirm__yes ${confirmCls ?? ""}`}
          onClick={onConfirm}
          disabled={loading}
        >
          {loading ? "Veuillez patienter…" : confirmLabel}
        </button>
        <button className="order-cancel-confirm__no" onClick={onCancel} disabled={loading}>
          Retour
        </button>
      </div>
    </div>
  );
}
