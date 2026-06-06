import { memo } from "react";
import { useNavigate } from "react-router-dom";
import { useMarketplace } from "../../context/MarketplaceContext";
import { HeartIcon, FavoritesIcon } from "../../components/icons/Icons";
import { CONDITION_CLASS } from "../../constants/data";
import { resolveImage, onImgError } from "../../utils/imageUtils";
import { formatPrice } from "../../utils/priceUtils";
import { getSeller } from "../../utils/sellerUtils";
import "./Favorites.css";

const FavoriteCard = memo(function FavoriteCard({ item }) {
  const navigate = useNavigate();
  const { toggleFavorite } = useMarketplace();
  const badgeClass  = CONDITION_CLASS[item.condition_id] || "";
  const imgSrc      = resolveImage(item);
  const priceStr    = formatPrice(item.price);
  const { name: sellerName, initials: sellerInit, color: sellerColor } = getSeller(item);

  return (
    <article
      className="fav-card animate-fade-up"
      onClick={() => navigate(`/produit/${item.id}`)}
      aria-label={`${item.title ?? "Produit"}, ${priceStr} MAD`}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && navigate(`/produit/${item.id}`)}
    >
      <div className="fav-card__img-wrap">
        <img
          className="fav-card__img"
          src={imgSrc}
          alt={item.title ?? "Article sauvegardé"}
          loading="lazy"
          decoding="async"
          onError={onImgError}
        />
        {item.condition && (
          <span className={`fav-card__badge card__badge ${badgeClass}`}>
            {item.condition}
          </span>
        )}
        <button
          className="fav-card__remove"
          onClick={(e) => { e.stopPropagation(); toggleFavorite(item); }}
          aria-label="Retirer des favoris"
        >
          <HeartIcon filled={true} />
        </button>
      </div>
      <div className="fav-card__info">
        <p className="fav-card__price">{priceStr} MAD</p>
        <p className="fav-card__title">{item.title ?? "Sans titre"}</p>
        <div className="fav-card__seller">
          <span className="fav-card__avatar" style={{ background: sellerColor }}>
            {sellerInit}
          </span>
          <span className="fav-card__username">@{sellerName}</span>
        </div>
      </div>
    </article>
  );
});

function Favorites() {
  const { favorites } = useMarketplace();

  return (
    <div className="favorites-page">
      <div className="favorites-page__inner">

        <div className="favorites-page__header">
          <div className="favorites-page__title-row">
            <FavoritesIcon />
            <h1 className="favorites-page__title">Articles sauvegardés</h1>
          </div>
          {favorites.length > 0 && (
            <p className="favorites-page__count">
              {favorites.length} article{favorites.length !== 1 ? "s" : ""} sauvegardé{favorites.length !== 1 ? "s" : ""}
            </p>
          )}
        </div>

        {favorites.length === 0 ? (
          <div className="favorites-empty">
            <p className="favorites-empty__icon">🤍</p>
            <p className="favorites-empty__title">Rien de sauvegardé pour l'instant</p>
            <p className="favorites-empty__sub">
              Appuyez sur le cœur d'un article pour le sauvegarder ici.
            </p>
          </div>
        ) : (
          <div className="favorites-grid">
            {favorites.map((item) => (
              <FavoriteCard
                key={item.id}
                item={item}
              />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}

export default Favorites;
