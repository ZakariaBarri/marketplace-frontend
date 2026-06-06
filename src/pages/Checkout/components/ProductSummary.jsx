import { resolveImage, onImgError } from "../../../utils/imageUtils";
import { formatPrice } from "../../../utils/priceUtils";

/* ─────────────────────────────────────────────────────────────────────────────
   ProductSummary
   Left panel — product image, title, meta, price
───────────────────────────────────────────────────────────────────────────── */
export function ProductSummary({ product }) {
  const imgSrc = resolveImage(product);
  const title  = product.title || product.name || "Produit";

  return (
    <div className="co-panel co-product" data-section="product-summary">
      <p className="co-panel__label">Résumé de l'article</p>

      {/* Image */}
      <div className="co-product__img-wrap">
        <img
          className="co-product__img"
          src={imgSrc}
          alt={title}
          onError={onImgError}
          loading="lazy"
        />
        {product.condition && (
          <span className="co-product__badge">{product.condition}</span>
        )}
      </div>

      {/* Title */}
      <h2 className="co-product__title">{title}</h2>

      {/* Meta row */}
      <div className="co-product__meta">
        {product.size && (
          <span className="co-product__chip">Taille {product.size}</span>
        )}
        {product.brand && (
          <span className="co-product__chip co-product__chip--muted">
            {product.brand}
          </span>
        )}
        {product.seller?.name && (
          <span className="co-product__seller">par {product.seller.name}</span>
        )}
      </div>

      {/* Price */}
      <div className="co-product__price-row">
        <span className="co-product__price-label">Total à payer</span>
        <div className="co-product__price-amount">
          <span className="co-product__price-currency">MAD</span>
          <span className="co-product__price-value">
            {formatPrice(product.price)}
          </span>
        </div>
      </div>
    </div>
  );
}
