/*
  Status flow (seller side):
    pending  → [Accept]  [Reject]
    accepted → [Ship]    [Reject]
    shipped  → [Mark Delivered] [Failed Delivery]
*/
export default function SellerActionButtons({ status, onAction, loading }) {
  if (status === "pending") {
    return (
      <div className="order-card__actions">
        <button className="order-card__action order-card__action--accept" onClick={() => onAction("accept")} disabled={loading}>
          ✓ Accepter la commande
        </button>
        <button className="order-card__action order-card__action--reject" onClick={() => onAction("reject")} disabled={loading}>
          ✕ Rejeter
        </button>
      </div>
    );
  }

  if (status === "accepted") {
    return (
      <div className="order-card__actions">
        <button className="order-card__action order-card__action--ship" onClick={() => onAction("ship")} disabled={loading}>
          🚚 Marquer comme expédiée
        </button>
        <button className="order-card__action order-card__action--reject" onClick={() => onAction("reject")} disabled={loading}>
          ✕ Rejeter
        </button>
      </div>
    );
  }

  if (status === "shipped") {
    return (
      <div className="order-card__actions">
        <button className="order-card__action order-card__action--deliver" onClick={() => onAction("deliver")} disabled={loading}>
          ✓ Marquer comme livrée
        </button>
        <button className="order-card__action order-card__action--failed" onClick={() => onAction("failed_delivery")} disabled={loading}>
          ⚠ Livraison échouée
        </button>
      </div>
    );
  }

  return null;
}
