import { useState, useCallback, useMemo, memo, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useProductById } from "../../hooks/useProductById";
import { useMyProducts }  from "../../hooks/useMyProducts";
import {
  HeartIcon,
  ArrowLeftIcon,
  ShoppingBagIcon,
  TagIcon,
  RulerIcon,
  TruckIcon,
  TrashIcon,
  EditIcon,
} from "../../components/icons/Icons";
import EditProductModal from "../../components/EditProductModal/EditProductModal";
import ProductGallery from "../../components/ProductGallery/ProductGallery";
import { CONDITION_CLASS } from "../../constants/data";
import { formatPrice } from "../../utils/priceUtils";
import { getSeller } from "../../utils/sellerUtils";
import { timeAgo } from "../../utils/formatDate";
import { clearProductCache } from "../../services/productService";
import Rating from "../../components/Rating/Rating";
import "./ProductDetails.css";

/* ─────────────────────────────────────────────────────────────────────────────
   ProductDetails  (v5 — real seller rating + smart UX badges)

   New in v5:
   • SellerSection extracted as memo'd sub-component — zero re-renders unless
     seller data changes (satisfies performance requirement §8)
   • sellerBadge computed once with useMemo inside SellerSection
   • "Meilleur vendeur" badge when rating >= 4.5, "Note basse" when rating < 2
     and count > 0  (both subtle — no heavy styling)
   • All existing CSS classes untouched
───────────────────────────────────────────────────────────────────────────── */

/* ── SellerSection ───────────────────────────────────────────────────────── */
/**
 * Isolated memo component: only re-renders when seller props change.
 * Keeps rating badge computation out of the main render path.
 */
const SellerSection = memo(function SellerSection({
  name, initials, color, rating, reviewsCount, dateLabel,
}) {
  /* Compute badge once — never recalculated unless rating/count change */
  const badge = useMemo(() => {
    if (reviewsCount === 0) return null;                    // new seller — Rating handles it
    if (rating >= 4.5)      return { label: "Meilleur vendeur", mod: "top" };
    if (rating < 2)         return { label: "Note basse", mod: "low" };
    return null;
  }, [rating, reviewsCount]);

  return (
    <div className="pd-seller-row">
      {/* Avatar */}
      <span
        className="pd-seller-avatar"
        style={{ background: color }}
        aria-hidden="true"
      >
        {initials}
      </span>

      {/* Name + rating + optional badge */}
      <div>
        {/* Name row — badge sits inline after the name, stays subtle */}
        <p className="pd-seller-name">
          @{name}
          {badge && (
            <span
              className={`pd-seller-badge pd-seller-badge--${badge.mod}`}
              aria-label={badge.label}
            >
              {badge.label}
            </span>
          )}
        </p>

        {/* Rating row — Rating component handles "Nouveau vendeur" state */}
        <div className="pd-seller-rating">
          <Rating rating={rating} count={reviewsCount} size="md" />
          {dateLabel && (
            <span className="pd-seller-date"> · {dateLabel}</span>
          )}
        </div>
      </div>
    </div>
  );
});

/* ── Skeleton ────────────────────────────────────────────────────────────── */
function ProductSkeleton({ onBack }) {
  return (
    <div className="pd-page">
      <button className="pd-back" onClick={onBack} aria-label="Retour">
        <ArrowLeftIcon /><span>Retour</span>
      </button>
      <div className="pd-layout">
        <div className="pd-img-col">
          <div className="pd-gallery">
            <div className="pd-gallery__main skeleton" />
            <div className="pd-gallery__thumbs">
              {[0, 1, 2].map((i) => (
                <div key={i} className="pd-gallery__thumb-wrap skeleton" />
              ))}
            </div>
          </div>
        </div>
        <div className="pd-info-col">
          <div className="pd-skel-seller">
            <div className="pd-skel-avatar skeleton" />
            <div className="pd-skel-lines">
              <div className="skeleton" style={{ height: 14, width: 120, borderRadius: 6 }} />
              <div className="skeleton" style={{ height: 12, width: 80,  borderRadius: 6, marginTop: 6 }} />
            </div>
          </div>
          <div className="skeleton" style={{ height: 32, width: "85%", borderRadius: 8, marginTop: 8 }} />
          <div className="skeleton" style={{ height: 28, width: 100,   borderRadius: 8, marginTop: 12 }} />
          <div className="pd-skel-pills">
            {[90, 90, 90].map((w, i) => (
              <div key={i} className="skeleton" style={{ height: 32, width: w, borderRadius: 999 }} />
            ))}
          </div>
          <div className="skeleton" style={{ height: 100, borderRadius: 10, marginTop: 8 }} />
          <div className="pd-skel-actions">
            <div className="skeleton" style={{ height: 52, flex: 1,   borderRadius: 10 }} />
            <div className="skeleton" style={{ height: 52, width: 100, borderRadius: 10 }} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Main page ───────────────────────────────────────────────────────────── */
function ProductDetails({ onAuth }) {
  const { id }   = useParams();
  const navigate = useNavigate();

  const {
    toggleFavorite, isFavorite,
    requireAuth, currentUser, deleteListing, editListing,
  } = useMarketplace();

  const { myProducts } = useMyProducts();

  const { product: apiProduct, loading, error: apiError } = useProductById(id);

  // Optimistic fallback — show instantly from myProducts while API loads
  const ctxProduct = myProducts.find(
    (p) => String(p.id) === String(id)
  ) ?? null;

  const item = apiProduct ?? ctxProduct;

  const [favBump,         setFavBump]         = useState(false);

  /* ── Delete state ── */
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting,          setDeleting]          = useState(false);
  const [deleteError,       setDeleteError]        = useState("");
  const [deleted,           setDeleted]            = useState(false);

  /* ── Edit modal state ── */
  const [editOpen, setEditOpen] = useState(false);

  /* ── ESC closes delete confirm ── */
  useEffect(() => {
    if (!showDeleteConfirm) return;
    const h = (e) => { if (e.key === "Escape" && !deleting) setShowDeleteConfirm(false); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [showDeleteConfirm, deleting]);

  /* ── Loading state ── */
  if (loading && !item) {
    return <ProductSkeleton onBack={() => navigate(-1)} />;
  }

  /* ── Error / not-found state ── */
  if (!item) {
    return (
      <div className="pd-notfound animate-fade-up">
        <p className="pd-notfound__emoji">{apiError ? "⚠️" : "🔍"}</p>
        <h2 className="pd-notfound__title">
          {apiError ? "Une erreur s'est produite" : "Produit introuvable"}
        </h2>
        <p className="pd-notfound__sub">
          {apiError || "Cet article a peut-être été supprimé ou le lien est invalide."}
        </p>
        <button className="pd-notfound__btn" onClick={() => navigate(-1)}>
          ← Retour
        </button>
      </div>
    );
  }

  /* ── Derived values (all null-safe) ── */
  const liked = isFavorite(item.id);

  const priceStr = formatPrice(item.price);
  const dateLabel = timeAgo(item.createdAt ?? item.created_at);

  const {
    name:         sellerName,
    initials:     sellerInit,
    color:        sellerColor,
    rating:       sellerRating,
    reviewsCount: sellerReviewsCount,
  } = getSeller(item);

  /* ── Derived: is the current user the seller of this product?
     Only trust item.user_id (real API field).
     Avoid matching mock data seller.id values which can collide
     with any real user's id (both start at 1).              ── */
  const isSeller = !!(
    currentUser &&
    item &&
    item.user_id &&
    String(item.user_id) === String(currentUser.id)
  );

  /* ── Handlers ── */
  async function handleDelete() {
    setDeleting(true);
    setDeleteError("");
    const { success: ok, error } = await deleteListing(item.id);
    setDeleting(false);
    if (!ok) {
      setDeleteError(error || "Échec de la suppression. Veuillez réessayer.");
      return;
    }
    setDeleted(true);
    // Brief success feedback, then navigate home
    setTimeout(() => navigate("/"), 1200);
  }
  function handleBuy() {
    if (!requireAuth()) { onAuth?.(); return; }
    navigate(`/demande-achat/${item.id}`);
  }


  function handleFavorite() {
    if (!requireAuth()) { onAuth?.(); return; }
    toggleFavorite(item);
    if (!liked) {
      setFavBump(true);
      setTimeout(() => setFavBump(false), 400);
    }
  }

  /* ── Deleted success screen ── */
  if (deleted) {
    return (
      <div className="pd-notfound animate-fade-up">
        <p className="pd-notfound__emoji">✓</p>
        <h2 className="pd-notfound__title">Annonce supprimée</h2>
        <p className="pd-notfound__sub">Redirection vers l'accueil…</p>
      </div>
    );
  }

  /* ── Render ── */
  return (
    <div className="pd-page animate-fade-up">

      <button className="pd-back" onClick={() => navigate(-1)} aria-label="Retour">
        <ArrowLeftIcon /><span>Retour</span>
      </button>

      <div className="pd-layout">

        {/* ══ Left — sticky gallery ══ */}
        <div className="pd-img-col">
          <ProductGallery
            images={item.images}
            mainImage={item.main_image}
            title={item.title}
            condition={item.condition}
            conditionId={item.condition_id}
          />
        </div>

        {/* ══ Right — product info ══ */}
        <div className="pd-info-col">

          {/* Seller section — memoised, only re-renders if seller changes */}
          <SellerSection
            name={sellerName}
            initials={sellerInit}
            color={sellerColor}
            rating={sellerRating}
            reviewsCount={sellerReviewsCount}
            dateLabel={dateLabel}
          />

          {/* Title & price */}
          <div className="pd-header">
            <h1 className="pd-title">{item.title ?? "Sans titre"}</h1>
            <p className="pd-price">{priceStr} <span className="pd-price__currency">MAD</span></p>
          </div>

          {/* Meta pills */}
          <div className="pd-meta" aria-label="Détails du produit">
            {(item.size?.name ?? item.size) && (
              <span className="pd-meta-pill">
                <RulerIcon />Size {item.size?.name ?? item.size}
              </span>
            )}
            {item.condition && (
              <span className="pd-meta-pill">
                <TagIcon />{item.condition}
              </span>
            )}
            {item.category && (
              <span className="pd-meta-pill pd-meta-pill--category">
                {item.category}
              </span>
            )}
          </div>

          {/* Description — only rendered when present */}
          {item.description ? (
            <div className="pd-description-wrap">
              <p className="pd-description-label">Description</p>
              <p className="pd-description">{item.description}</p>
            </div>
          ) : null}

          <div className="pd-divider" aria-hidden="true" />

          {/* Actions */}
          <div className="pd-actions">
            {isSeller ? (
              <p className="pd-owner-note">Ceci est votre produit</p>
            ) : (
              <>
                <button
                  className="pd-buy-btn"
                  onClick={handleBuy}
                >
                  <ShoppingBagIcon />
                  Demander
                </button>

                <button
                  className={`pd-fav-btn ${liked ? "is-liked" : ""} ${favBump ? "is-bumping" : ""}`}
                  onClick={handleFavorite}
                  aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
                  aria-pressed={liked}
                >
                  <HeartIcon filled={liked} />
                  {liked ? "Sauvegardé" : "Sauvegarder"}
                </button>
              </>
            )}
          </div>

          {/* Shipping note */}
          <div className="pd-shipping">
            {/*<TruckIcon />*/}
            <span>Le vendeur peut accepter ou refuser votre demande.</span>
          </div>

          {/* ── Seller-only actions ───────────────────────────────────── */}
          {isSeller && (
            <div className="pd-seller-actions">
              <button
                className="pd-seller-actions__edit"
                type="button"
                onClick={() => setEditOpen(true)}
                disabled={deleting}
              >
                <EditIcon /> Modifier l'annonce
              </button>

              {!showDeleteConfirm ? (
                <button
                  className="pd-seller-actions__delete"
                  type="button"
                  onClick={() => { setDeleteError(""); setShowDeleteConfirm(true); }}
                  disabled={deleting}
                >
                  <TrashIcon /> Supprimer l'annonce
                </button>
              ) : (
                <div className="pd-delete-confirm" role="alertdialog" aria-label="Confirmer la suppression">
                  <p className="pd-delete-confirm__question">
                    Êtes-vous sûr de vouloir supprimer ce produit ?
                  </p>
                  {deleteError && (
                    <p className="pd-delete-confirm__error" role="alert">{deleteError}</p>
                  )}
                  <div className="pd-delete-confirm__row">
                    <button
                      className="pd-delete-confirm__yes"
                      type="button"
                      onClick={handleDelete}
                      disabled={deleting}
                    >
                      {deleting ? "Suppression…" : "Oui, supprimer"}
                    </button>
                    <button
                      className="pd-delete-confirm__no"
                      type="button"
                      onClick={() => { setShowDeleteConfirm(false); setDeleteError(""); }}
                      disabled={deleting}
                    >
                      Conserver
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      {/* Edit modal — only mounted for sellers */}
      {isSeller && (
        <EditProductModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          product={item}
        />
      )}



    </div>
  );
}

export default ProductDetails;
