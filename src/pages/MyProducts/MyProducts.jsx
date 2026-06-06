import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useMyProducts } from "../../hooks/useMyProducts";
import { useMetaData } from "../../hooks/useMetaData";
import {
  EditIcon, TrashIcon,
} from "../../components/icons/Icons";
import { CONDITION_CLASS } from "../../constants/data";
import { resolveImage, onImgError } from "../../utils/imageUtils";
import { formatPrice } from "../../utils/priceUtils";
import EditProductModal from "../../components/EditProductModal/EditProductModal";
import "./MyProducts.css";

/* ──────────────────────────────────────────────────────────────────────────
   Status configuration — maps API status values to UI labels and modifiers
────────────────────────────────────────────────────────────────────────── */
export const PRODUCT_STATUS = {
  available: { label: "Disponible", modifier: "available" },
  reserved:  { label: "Réservé",    modifier: "reserved"  },
  sold:      { label: "Vendu",      modifier: "sold"      },
};

/** Returns the resolved status config, falling back gracefully for unknowns. */
function resolveStatus(status) {
  const key = (status || "").toLowerCase();
  return (
    PRODUCT_STATUS[key] ?? { label: status || "Inconnu", modifier: "unknown" }
  );
}

/** Actions are available only on active (available / reserved) listings. */
const ACTIONABLE_STATUSES = new Set(["available", "reserved"]);

/** Sold listings are closed — dimmed card, no actions. */
const CLOSED_STATUSES = new Set(["sold"]);

/* ──────────────────────────────────────────────────────────────────────────
   Orders count badge — small, inline, tasteful
────────────────────────────────────────────────────────────────────────── */
function OrdersBadge({ count }) {
  if (count === undefined || count === null) return null;
  const n = Number(count);

  return (
    <div className="mp-card__orders">
      <svg
        className="mp-card__orders-icon"
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M2 2h1.5l1.8 7.2a1 1 0 0 0 .97.8h5.46a1 1 0 0 0 .97-.76L13.5 5H4.5"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="6.5" cy="13" r="1" fill="currentColor" />
        <circle cx="11.5" cy="13" r="1" fill="currentColor" />
      </svg>
      <span className="mp-card__orders-count">{n}</span>
      <span className="mp-card__orders-label">
        {n === 1 ? "commande" : "commandes"}
      </span>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Skeleton loader
────────────────────────────────────────────────────────────────────────── */
function ProductSkeleton() {
  return (
    <div className="mp-grid">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="mp-skel-card">
          <div className="mp-skel-card__img skeleton" />
          <div className="mp-skel-card__body">
            <div className="skeleton mp-skel-price" />
            <div className="skeleton mp-skel-title" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Delete confirmation inline widget
────────────────────────────────────────────────────────────────────────── */
function DeleteConfirm({ onConfirm, onCancel, loading }) {
  return (
    <div
      className="mp-delete-confirm"
      onClick={(e) => e.stopPropagation()}
    >
      <p className="mp-delete-confirm__text">Supprimer cette annonce ?</p>
      <div className="mp-delete-confirm__btns">
        <button
          className="mp-delete-confirm__yes"
          onClick={onConfirm}
          disabled={loading}
        >
          {loading ? "Suppression…" : "Oui, supprimer"}
        </button>
        <button
          className="mp-delete-confirm__no"
          onClick={onCancel}
          disabled={loading}
        >
          Keep it
        </button>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Single listing card
────────────────────────────────────────────────────────────────────────── */
function ListingCard({ item, onEdit, onDelete }) {
  const navigate = useNavigate();
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const badgeClass = CONDITION_CLASS[item.condition_id] || CONDITION_CLASS[item.condition] || "";
  const { label: statusLabel, modifier: statusModifier } = resolveStatus(item.status);
  const isClosed     = CLOSED_STATUSES.has((item.status || "").toLowerCase());
  const isActionable = ACTIONABLE_STATUSES.has((item.status || "").toLowerCase());

  const price = formatPrice(item.price);

  async function handleDelete() {
    setBusy(true);
    await onDelete(item.id);
    setBusy(false);
  }

  return (
    <article className={`mp-card animate-fade-up${isClosed ? " is-closed" : ""}`}>
      {/* Image */}
      <div
        className="mp-card__img-wrap"
        role="button"
        tabIndex={0}
        onClick={() => navigate(`/produit/${item.id}`)}
        onKeyDown={(e) => e.key === "Enter" && navigate(`/produit/${item.id}`)}
        aria-label={`View ${item.title}`}
      >
        <img
          className="mp-card__img"
          src={resolveImage(item)}
          alt={item.title}
          loading="lazy"
          onError={onImgError}
        />
        {item.condition && (
          <span className={`mp-card__badge card__badge ${badgeClass}`}>
            {item.condition}
          </span>
        )}

        {/* Dynamic status badge — reflects real API status */}
        <span className={`mp-card__status mp-card__status--${statusModifier}`}>
          {statusLabel}
        </span>
      </div>

      {/* Body */}
      <div className="mp-card__body">
        <p className="mp-card__price">${price}</p>
        <p className="mp-card__title">{item.title}</p>
        {item.size && <p className="mp-card__size">{item.size}</p>}

        {/* Orders count — only rendered when data is present */}
        <OrdersBadge count={item.orders_count} />

        {showConfirm && (
          <DeleteConfirm
            onConfirm={handleDelete}
            onCancel={() => setShowConfirm(false)}
            loading={busy}
          />
        )}

        {!showConfirm && isActionable && (
          <div className="mp-card__actions">
            <button
              className="mp-card__action mp-card__action--edit"
              onClick={(e) => { e.stopPropagation(); onEdit(item); }}
              aria-label="Modifier l'annonce"
              title="Modifier"
            >
              <EditIcon />
            </button>
            <button
              className="mp-card__action mp-card__action--delete"
              onClick={(e) => { e.stopPropagation(); setShowConfirm(true); }}
              aria-label="Supprimer l'annonce"
              title="Supprimer"
            >
              <TrashIcon />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   My Products Page
────────────────────────────────────────────────────────────────────────── */
function MyProducts({ onSell }) {
  const navigate = useNavigate();
  const { deleteListing } = useMarketplace();

  const {
    myProducts,
    loading,
    error,
    refetch,
  } = useMyProducts();

  const { loadMetaData } = useMetaData();
  const [editingProduct, setEditingProduct] = useState(null);
  const [activeTab, setActiveTab] = useState("active");

  const activeListings = myProducts.filter((l) => !CLOSED_STATUSES.has((l.status || "").toLowerCase()));
  const soldListings   = myProducts.filter((l) =>  CLOSED_STATUSES.has((l.status || "").toLowerCase()));
  const shown = activeTab === "active" ? activeListings : soldListings;

  /* Prefetch metadata when we have items (needed for edit modal) */
  useEffect(() => {
    if (myProducts.length > 0) loadMetaData();
  }, [myProducts.length, loadMetaData]);

  const handleOpenEdit = useCallback((product) => {
    loadMetaData();
    setEditingProduct(product);
  }, [loadMetaData]);

  const handleDelete = useCallback(async (id) => {
    await deleteListing(id);
    refetch();
  }, [deleteListing, refetch]);

  return (
    <div className="mp-page">
      <div className="mp-page__inner">

        {/* Header */}
        <div className="mp-header">
          <div className="mp-header__left">
            <button
              className="mp-header__back"
              onClick={() => navigate("/profil")}
              aria-label="Retour au profil"
            >
              ← Profil
            </button>
            <div>
              <h1 className="mp-header__title">Mes Produits</h1>
              <p className="mp-header__subtitle">
                Manage your active and sold listings
              </p>
            </div>
          </div>
          <button className="mp-header__sell-btn" onClick={onSell}>
            + List an item
          </button>
        </div>

        {/* Summary strip — now includes total orders */}
        {!loading && !error && myProducts.length > 0 && (
          <div className="mp-summary">
            <div className="mp-summary__stat">
              <span className="mp-summary__value">{myProducts.length}</span>
              <span className="mp-summary__label">Total</span>
            </div>
            <div className="mp-summary__stat">
              <span className="mp-summary__value">{activeListings.length}</span>
              <span className="mp-summary__label">Actives</span>
            </div>
            <div className="mp-summary__stat">
              <span className="mp-summary__value">{soldListings.length}</span>
              <span className="mp-summary__label">Vendus</span>
            </div>

          </div>
        )}

        {/* Sub-tabs */}
        {!loading && !error && myProducts.length > 0 && (
          <div className="mp-tabs" role="tablist">
            <button
              role="tab"
              aria-selected={activeTab === "active"}
              className={`mp-tab ${activeTab === "active" ? "is-active" : ""}`}
              onClick={() => setActiveTab("active")}
            >
              Active
              {activeListings.length > 0 && (
                <span className="mp-tab__count">{activeListings.length}</span>
              )}
            </button>
            <button
              role="tab"
              aria-selected={activeTab === "sold"}
              className={`mp-tab ${activeTab === "sold" ? "is-active" : ""}`}
              onClick={() => setActiveTab("sold")}
            >
              Sold
              {soldListings.length > 0 && (
                <span className="mp-tab__count">{soldListings.length}</span>
              )}
            </button>
          </div>
        )}

        {/* Content */}
        <div className="mp-content" role="tabpanel">
          {loading && <ProductSkeleton />}

          {!loading && error && (
            <div className="mp-notice mp-notice--error">
              <span>⚠️</span>
              <div>
                <p className="mp-notice__title">Impossible de charger les produits</p>
                <p className="mp-notice__sub">{error}</p>
                <button className="mp-notice__retry" onClick={refetch}>
                  Try again
                </button>
              </div>
            </div>
          )}

          {!loading && !error && myProducts.length === 0 && (
            <div className="mp-empty">
              <span className="mp-empty__icon">🛍️</span>
              <p className="mp-empty__title">Aucune annonce pour l'instant</p>
              <p className="mp-empty__sub">
                Start selling items from your wardrobe.
              </p>
              <button className="mp-empty__cta" onClick={onSell}>
                + List your first item
              </button>
            </div>
          )}

          {!loading && !error && myProducts.length > 0 && shown.length === 0 && (
            <div className="mp-empty">
              <span className="mp-empty__icon">
                {activeTab === "active" ? "🏷️" : "✅"}
              </span>
              <p className="mp-empty__title">
                {activeTab === "active" ? "Tous les articles vendus !" : "Rien de vendu pour l'instant"}
              </p>
              {activeTab === "active" && (
                <button className="mp-empty__cta" onClick={onSell}>
                  + List a new item
                </button>
              )}
            </div>
          )}

          {!loading && !error && shown.length > 0 && (
            <div className="mp-grid">
              {shown.map((item) => (
                <ListingCard
                  key={item.id}
                  item={item}
                  onEdit={handleOpenEdit}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Edit modal */}
      <EditProductModal
        open={!!editingProduct}
        product={editingProduct}
        onClose={() => setEditingProduct(null)}
      />
    </div>
  );
}

export default MyProducts;
