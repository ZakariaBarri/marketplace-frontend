import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import ProductCard from "../ProductCard/ProductCard";
import SkeletonCard from "../ui/SkeletonCard";
import { useProducts } from "../../hooks/useProducts";
import { TABS, SORT_OPTIONS } from "../../constants/data";
import "./Feed.css";

function Feed({ onAuth, search = "", categoryId = null }) {
  const [activeTab, setActiveTab] = useState("all");
  const [sort,      setSort]      = useState("default");

  const {
    products,
    loading,
    loadingMore,
    error,
    pagination,
    loadMore,
    reload,
  } = useProducts({ tab: activeTab, search, category_id: categoryId });

  // Keep loadMore always fresh inside the observer without re-creating it
  const loadMoreRef   = useRef(loadMore);
  loadMoreRef.current = loadMore;

  // ── Callback ref: observer is created/destroyed as the sentinel
  //    enters/leaves the DOM — works correctly with React StrictMode
  const observerRef = useRef(null);

  const sentinelRef = useCallback((node) => {
    // Clean up any previous observer
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }

    if (!node) return; // sentinel unmounted

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadMoreRef.current();
        }
      },
      { rootMargin: "0px 0px 300px 0px", threshold: 0 }
    );

    observer.observe(node);
    observerRef.current = observer;
  }, []); // stable — loadMoreRef handles freshness

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, []);

  const sorted = useMemo(() => {
    if (sort === "price-asc")  return [...products].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") return [...products].sort((a, b) => b.price - a.price);
    if (sort === "popular")    return [...products].sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0));
    return products;
  }, [products, sort]);

  return (
    <section className="feed" aria-label="Fil de produits">

      {/* ── Tab bar ── */}
      <div className="feed__tabs" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            role="tab"
            className={`feed__tab ${activeTab === tab.key ? "is-active" : ""}`}
            aria-selected={activeTab === tab.key}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Meta / sort ── */}
      <div className="feed__meta">
        <p className="feed__count">
          {loading
            ? "Chargement…"
            : error
              ? "Impossible de charger les produits"
              : pagination.total > 0
                ? `${pagination.total} article${pagination.total !== 1 ? "s" : ""}`
                : `${sorted.length} article${sorted.length !== 1 ? "s" : ""}`}
        </p>
        <div className="feed__sort">
          <label htmlFor="sort-select" className="feed__sort-label">Trier :</label>
          <select
            id="sort-select"
            className="feed__sort-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Product grid ── */}
      <div className="feed__grid" role="list" aria-busy={loading}>
        {loading ? (
          Array(10).fill(0).map((_, i) => <SkeletonCard key={i} />)
        ) : error ? (
          <div className="feed__empty feed__error" role="alert">
            <p className="feed__empty-icon">⚠️</p>
            <p className="feed__empty-title">Une erreur s'est produite</p>
            <p className="feed__empty-sub">{error}</p>
            <button className="feed__retry-btn" onClick={reload}>Réessayer</button>
          </div>
        ) : sorted.length === 0 ? (
          <div className="feed__empty" role="status">
            <p className="feed__empty-icon">🕵️</p>
            <p className="feed__empty-title">Aucun produit trouvé</p>
            <p className="feed__empty-sub">Essayez une autre catégorie ou revenez bientôt.</p>
          </div>
        ) : (
          sorted.map((item, index) => (
            <div key={item.id} role="listitem">
              <ProductCard item={item} delay={Math.min(index * 25, 150)} onAuth={onAuth} />
            </div>
          ))
        )}
      </div>

      {/* ── Sentinel — callback ref attaches observer as soon as node exists ── */}
      <div ref={sentinelRef} className="feed__sentinel" aria-hidden="true" />

      {/* ── Loading more spinner ── */}
      {loadingMore && (
        <div className="feed__autoload-indicator" role="status" aria-live="polite">
          <span className="feed__load-more-spinner" aria-hidden="true" />
          <span className="feed__autoload-text">Chargement en cours…</span>
        </div>
      )}

      {/* ── Load More button (manual fallback) ── */}
      {!loading && !error && sorted.length > 0 && (
        <div className="feed__pagination">
          {pagination.hasNext ? (
            <button
              className={`feed__load-more ${loadingMore ? "is-loading" : ""}`}
              onClick={loadMore}
              disabled={loadingMore}
            >
              {loadingMore ? (
                <><span className="feed__load-more-spinner" aria-hidden="true" />Chargement…</>
              ) : (
                `Charger plus  ·  Page ${pagination.currentPage} sur ${pagination.lastPage}`
              )}
            </button>
          ) : (
            <p className="feed__end-note">
              Vous avez tout vu — {pagination.total || sorted.length} articles ✓
            </p>
          )}
        </div>
      )}

    </section>
  );
}

export default Feed;
