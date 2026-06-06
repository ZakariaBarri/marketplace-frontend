import { useState, useCallback, memo, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { HeartIcon, HeartSmallIcon } from "../icons/Icons";
import { CONDITION_CLASS } from "../../constants/data";
import { useMarketplace } from "../../context/MarketplaceContext";
import { resolveImage, onImgError } from "../../utils/imageUtils";
import { formatPrice } from "../../utils/priceUtils";
import { getSeller } from "../../utils/sellerUtils";
import { timeAgo } from "../../utils/formatDate";
import Rating from "../Rating/Rating";
import "./ProductCard.css";

function ProductCard({ item, delay = 0, onAuth }) {
  const navigate = useNavigate();
  const { toggleFavorite, isFavorite, requireAuth } = useMarketplace();

  const liked                    = isFavorite(item.id);
  const [bouncing, setBouncing]  = useState(false);
  const [likeCount, setLikeCount] = useState(item.likes ?? 0);

  const handleLike = useCallback(
    (e) => {
      e.stopPropagation();
      if (!requireAuth()) { onAuth?.(); return; }
      const next = !liked;
      toggleFavorite(item);
      setLikeCount((c) => (next ? c + 1 : c - 1));
      if (next) {
        setBouncing(true);
        setTimeout(() => setBouncing(false), 400);
      }
    },
    [liked, item, toggleFavorite, requireAuth, onAuth]
  );

  const badgeClass  = useMemo(() => CONDITION_CLASS[item.condition_id] || "", [item.condition_id]);
  const imgSrc      = useMemo(() => resolveImage(item), [item]);
  const priceStr    = useMemo(() => formatPrice(item.price), [item.price]);
  const dateLabel   = useMemo(() => timeAgo(item.createdAt ?? item.created_at), [item.createdAt, item.created_at]);
  const sellerData  = useMemo(() => getSeller(item), [item]);

  const { name: sellerName, initials: sellerInit, color: sellerColor,
          rating: sellerRating, reviewsCount: sellerReviewsCount } = sellerData;

  const isSold = item.status === "sold";

  return (
    <article
      className="card"
      style={{ animationDelay: `${delay}ms` }}
      aria-label={`${item.title ?? "Produit"}, ${priceStr} MAD`}
      onClick={() => navigate(`/produit/${item.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && navigate(`/produit/${item.id}`)}
    >
      {/* ── Image ── */}
      <div className="card__img-wrap">
        <img
          className="card__img"
          src={imgSrc}
          alt={item.title ?? "Image du produit"}
          loading="lazy"
          decoding="async"
          onError={onImgError}
        />

        {/* Condition badge */}
        {item.condition && (
          <span className={`card__badge ${badgeClass}`}>
            {item.condition}
          </span>
        )}

        {/* Sold overlay */}
        {isSold && (
          <div className="card__sold-overlay">
            <span className="card__sold-label">Vendu</span>
          </div>
        )}

        {/* Like button */}
        <button
          className={`card__like-btn ${liked ? "is-liked" : ""} ${bouncing ? "just-liked" : ""}`}
          onClick={handleLike}
          aria-label={liked ? "Retirer des favoris" : "Ajouter aux favoris"}
          aria-pressed={liked}
        >
          <HeartIcon filled={liked} />
        </button>
      </div>

      {/* ── Info ── */}
      <div className="card__info">

        {/* Price */}
        <div className="card__price-row">
          <p className="card__price">{priceStr}</p>
          <span className="card__currency">MAD</span>
        </div>

        {/* Title */}
        <p className="card__title">{item.title ?? "Sans titre"}</p>

        {/* Seller + likes */}
        <div className="card__meta">
          <div className="card__seller">
            <span
              className="card__avatar"
              style={{ background: sellerColor }}
              aria-hidden="true"
            >
              {sellerInit}
            </span>
            <span className="card__username">@{sellerName}</span>
          </div>

          <div className="card__likes">
            <HeartSmallIcon filled={liked} />
            <span className={`card__likes-count ${liked ? "is-liked" : ""}`}>
              {likeCount}
            </span>
          </div>
        </div>

        {/* Date — desktop only */}
        {dateLabel && (
          <p className="card__date">{dateLabel}</p>
        )}

        {/* Rating — desktop only */}
        <div className="card__rating">
          <Rating rating={sellerRating} count={sellerReviewsCount} size="sm" />
        </div>

      </div>
    </article>
  );
}

export default memo(ProductCard);
