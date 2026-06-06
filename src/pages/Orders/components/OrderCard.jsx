import { useState } from "react";
import {
  cancelOrder, acceptOrder, shipOrder,
  deliverOrder, failedDeliveryOrder, rejectOrder,
} from "../../../api/orders";
import { onImgError }   from "../../../utils/imageUtils";
import { formatPrice }  from "../../../utils/priceUtils";
import { STATUS_CONFIG, SHOWS_TIMELINE, isTerminal } from "../../../constants/orders";
import StatusTimeline         from "./StatusTimeline";
import StatusBanner           from "./StatusBanner";
import SellerActionButtons    from "./SellerActionButtons";
import { ReviewPanel, ReviewDisplay } from "./ReviewWidgets";
import { ActionHint, AddressBadge, ConfirmPanel } from "./OrderCardHelpers";

/* Map action key → confirm dialog config + API function */
const CONFIRM_CONFIG = {
  accept: {
    message: "Accepter cette commande ?", confirmLabel: "Oui, accepter",
    confirmCls: "order-cancel-confirm__yes--accept", fn: acceptOrder,
  },
  ship: {
    message: "Marquer cette commande comme expédiée ?", confirmLabel: "Oui, expédiée",
    confirmCls: "order-cancel-confirm__yes--accept", fn: shipOrder,
  },
  reject: {
    message: "Rejeter cette commande ? Cette action est irréversible.", confirmLabel: "Oui, rejeter",
    confirmCls: "order-cancel-confirm__yes--danger", fn: rejectOrder,
  },
  deliver: {
    message: "Marquer cette commande comme livrée ?", confirmLabel: "Oui, livrée",
    confirmCls: "order-cancel-confirm__yes--accept", fn: deliverOrder,
  },
  failed_delivery: {
    message: "Signaler une tentative de livraison échouée ?", confirmLabel: "Oui, signaler",
    confirmCls: "order-cancel-confirm__yes--danger", fn: failedDeliveryOrder,
  },
};

export default function OrderCard({ order, isSaleView, onRefetch }) {
  const [showCancel,    setShowCancel]    = useState(false);
  const [cancelError,   setCancelError]   = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [sellerError,   setSellerError]   = useState("");
  const [showReview,    setShowReview]    = useState(false);
  const [freshReview,   setFreshReview]   = useState(null);

  const product   = order.product ?? {};
  const otherUser = isSaleView ? order.buyer : order.seller;
  const st        = STATUS_CONFIG[order.status] ?? STATUS_CONFIG.pending;
  const priceStr  = formatPrice(order.price ?? product.price);
  const orderId   = String(order.id).substring(0, 8).toUpperCase();
  const terminal  = isTerminal(order.status);
  const reviewed  = !!order.my_review || !!freshReview;

  const date = order.created_at
    ? new Date(order.created_at).toLocaleDateString("fr-FR", {
        month: "short", day: "numeric", year: "numeric",
      })
    : "";

  const canCancel    = !isSaleView && ["pending", "accepted"].includes(order.status);
  const canSellerAct =  isSaleView && ["pending", "accepted", "shipped"].includes(order.status);

  async function handleCancel() {
    setActionLoading(true);
    const { error } = await cancelOrder(order.id);
    setActionLoading(false);
    if (error) { setCancelError(error); return; }
    setShowCancel(false);
    onRefetch?.();
  }

  async function handleSellerConfirm() {
    const cfg = CONFIRM_CONFIG[pendingAction];
    if (!cfg) return;
    setActionLoading(true);
    setSellerError("");
    const { error } = await cfg.fn(order.id);
    setActionLoading(false);
    if (error) { setSellerError(error); return; }
    setPendingAction(null);
    onRefetch?.();
  }

  return (
    <div className={`order-card animate-fade-up ${terminal ? "is-cancelled" : ""}`}>

      {/* Product image */}
      <div className="order-card__img-wrap">
        <img
          className="order-card__img"
          src={product.main_image || ""}
          alt={product.title}
          loading="lazy"
          onError={onImgError}
        />
        {order.status === "delivered" && (
          <span className="order-card__sold-overlay">SOLD</span>
        )}
      </div>

      {/* Info column */}
      <div className="order-card__info">

        {/* Top row */}
        <div className="order-card__top">
          <div className="order-card__titles">
            <p className="order-card__title">{product.title ?? "Article"}</p>
            <p className="order-card__price">{priceStr} MAD</p>
          </div>
          <span className={`order-card__status ${st.cls}`}>{st.label}</span>
        </div>

        {/* Meta row */}
        <div className="order-card__meta">
          <span className="order-card__id">N°{orderId}</span>
          {otherUser && (
            <>
              <span className="order-card__meta-dot">·</span>
              <span className="order-card__other-user">
                {isSaleView ? "Acheteur" : "Vendeur"}: {otherUser.name}
              </span>
            </>
          )}
          {date && (
            <>
              <span className="order-card__meta-dot">·</span>
              <span className="order-card__date">{date}</span>
            </>
          )}
        </div>

        <AddressBadge address={order.address} />

        {SHOWS_TIMELINE.has(order.status) && <StatusTimeline status={order.status} />}
        {terminal && <StatusBanner status={order.status} isSaleView={isSaleView} />}

        {/* Cancel confirm */}
        {showCancel && (
          <ConfirmPanel
            message="Annuler cette commande ?"
            confirmLabel={actionLoading ? "Annulation…" : "Oui, annuler"}
            onConfirm={handleCancel}
            onCancel={() => { setShowCancel(false); setCancelError(""); }}
            loading={actionLoading}
            error={cancelError}
          />
        )}

        {/* Seller confirm panel */}
        {pendingAction && (
          <ConfirmPanel
            {...CONFIRM_CONFIG[pendingAction]}
            onConfirm={handleSellerConfirm}
            onCancel={() => { setPendingAction(null); setSellerError(""); }}
            loading={actionLoading}
            error={sellerError}
          />
        )}

        {/* Action area */}
        {!showCancel && !pendingAction && (
          <div className="order-card__actions">
            {canCancel && (
              <button
                className="order-card__action order-card__action--cancel"
                onClick={() => setShowCancel(true)}
                disabled={actionLoading}
              >
                Cancel Order
              </button>
            )}
            {canSellerAct && (
              <SellerActionButtons
                status={order.status}
                onAction={setPendingAction}
                loading={actionLoading}
              />
            )}
            {!terminal && !canSellerAct && (
              <ActionHint status={order.status} isSaleView={isSaleView} />
            )}
            {order.can_review && !reviewed && !showReview && (
              <button
                className="order-card__action order-card__action--review"
                onClick={() => setShowReview(true)}
              >
                ⭐ Laisser un avis
              </button>
            )}
            {!showReview && (order.my_review || freshReview) && (
              <ReviewDisplay review={freshReview ?? order.my_review} />
            )}
          </div>
        )}
      </div>

      {/* Review panel */}
      {showReview && (
        <ReviewPanel
          orderId={order.id}
          onSuccess={(submittedReview) => {
            setFreshReview(submittedReview);
            setShowReview(false);
          }}
        />
      )}
    </div>
  );
}
