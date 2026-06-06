import { useState, useCallback, useEffect, memo } from "react";
import { onImgError, PLACEHOLDER } from "../../utils/imageUtils";
import "./ProductGallery.css";

/* ─────────────────────────────────────────────────────────────────────────────
   ProductGallery  (v2 — image-disappear bug fixes)

   BUG 1 — Image disappears on ctxProduct → apiProduct swap
     Cause: useEffect([images]) fired on every new array reference and called
     setMainLoaded(false), covering the already-visible image with the skeleton.
     Fix:   guard inside functional setState — bail early if URL hasn't changed.

   BUG 2 — key={selectedImage} on <img> forced DOM remount on every src change
     Cause: React unmounted + remounted the element, guaranteeing a blank frame
     before the browser could decode even a cached image.
     Fix:   removed the key; React reuses the DOM node, browser handles src swap.

   BUG 3 — boolean mainLoaded unreliable when src changes on a stable DOM node
     Cause: without key, changing src doesn't always fire onLoad (cached images),
     leaving mainLoaded=false and the skeleton permanently covering the image.
     Fix:   replaced boolean with loadedUrl — skeleton hides when
            loadedUrl === selectedImage, set from e.currentTarget.src in both
            onLoad and onError so the comparison works for any URL form.
───────────────────────────────────────────────────────────────────────────── */

function buildImageList(images, mainImage) {
  if (!Array.isArray(images) || images.length === 0) {
    return [{ id: "fallback", url: mainImage || PLACEHOLDER, is_main: true }];
  }
  return [...images].sort((a, b) => {
    if (a.is_main && !b.is_main) return -1;
    if (!a.is_main && b.is_main) return  1;
    return 0;
  });
}

function resolveInitialUrl(images, mainImage) {
  if (!Array.isArray(images) || images.length === 0) {
    return mainImage || PLACEHOLDER;
  }
  return (
    images.find((i) => i?.is_main)?.url
    ?? mainImage
    ?? images[0]?.url
    ?? PLACEHOLDER
  );
}

const ProductGallery = memo(function ProductGallery({
  images,
  mainImage,
  title       = "Produit",
  condition,
  conditionId,
}) {
  const imageList = buildImageList(images, mainImage);

  const [selectedImage,   setSelectedImage]   = useState(() =>
    resolveInitialUrl(images, mainImage)
  );
  const [isTransitioning, setIsTransitioning] = useState(false);

  // FIX 3: track the URL that finished loading instead of a plain boolean.
  // Skeleton shows when loadedUrl !== selectedImage; hides when they match.
  const [loadedUrl, setLoadedUrl] = useState("");

  // FIX 1: guard the reset — only update state when the cover URL actually changes.
  // New array reference alone (ctxProduct → apiProduct) must NOT clear loadedUrl.
  useEffect(() => {
    const initial = resolveInitialUrl(images, mainImage);
    setSelectedImage((prev) => {
      if (prev === initial) return prev;  // same URL → no-op, image stays visible
      setLoadedUrl("");                   // new URL → reset so skeleton appears
      return initial;
    });
  }, [images, mainImage]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleThumbClick = useCallback((url) => {
    if (url === selectedImage) return;
    setIsTransitioning(true);
    setTimeout(() => {
      setSelectedImage(url);
      setIsTransitioning(false);
    }, 120);
  }, [selectedImage]);

  // FIX 3 cont.: use e.currentTarget.src (the resolved absolute URL) for the
  // comparison, so it matches regardless of how selectedImage was specified.
  const handleMainLoad = useCallback((e) => {
    setLoadedUrl(e.currentTarget.src);
  }, []);

  const handleMainError = useCallback((e) => {
    onImgError(e);                      // replaces src with PLACEHOLDER
    setLoadedUrl(e.currentTarget.src);  // mark as "loaded" so skeleton clears
  }, []);

  const showThumbs  = imageList.length > 1;
  const mainVisible = loadedUrl === selectedImage;

  return (
    <div className="pgal">

      {/* ── Main image ─────────────────────────────────────────────── */}
      <div className="pgal__main-wrap">

        {!mainVisible && (
          <div className="pgal__skeleton" aria-hidden="true" />
        )}

        {/* FIX 2: no key prop — stable DOM node, browser handles src changes */}
        <img
          className={[
            "pgal__main-img",
            mainVisible     ? "pgal__main-img--visible"       : "",
            isTransitioning ? "pgal__main-img--transitioning" : "",
          ].join(" ").trim()}
          src={selectedImage}
          alt={`${title} — photo principale`}
          onLoad={handleMainLoad}
          onError={handleMainError}
        />

        {condition && (
          <span
            className={`pgal__badge card__badge pgal__badge--cond-${conditionId ?? 0}`}
            aria-label={`Condition: ${condition}`}
          >
            {condition}
          </span>
        )}

        {showThumbs && (
          <span className="pgal__counter" aria-live="polite" aria-atomic="true">
            {imageList.findIndex((i) => i.url === selectedImage) + 1}
            {" / "}
            {imageList.length}
          </span>
        )}
      </div>

      {/* ── Thumbnail strip ─────────────────────────────────────────── */}
      {showThumbs && (
        <div className="pgal__thumbs" role="list" aria-label="Photos du produit">
          {imageList.map((img, idx) => {
            const isActive = img.url === selectedImage;
            return (
              <button
                key={img.id ?? idx}
                role="listitem"
                type="button"
                className={["pgal__thumb", isActive ? "pgal__thumb--active" : ""].join(" ").trim()}
                onClick={() => handleThumbClick(img.url)}
                aria-label={`View photo ${idx + 1}${img.is_main ? " (cover)" : ""}`}
                aria-pressed={isActive}
              >
                <img
                  className="pgal__thumb-img"
                  src={img.url ?? PLACEHOLDER}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onError={onImgError}
                />
                {isActive && <span className="pgal__thumb-bar" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});

export default ProductGallery;
