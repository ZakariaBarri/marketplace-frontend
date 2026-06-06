import { useState, useMemo, useEffect, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import ProductCard         from "../../components/ProductCard/ProductCard";
import SkeletonCard        from "../../components/ui/SkeletonCard";
import { useProducts }     from "../../hooks/useProducts";
import { useCategories }   from "../../hooks/useCategories";
import { useMetaData }     from "../../hooks/useMetaData";
import { SORT_OPTIONS }    from "../../constants/data";
import FilterSidebar       from "./components/FilterSidebar";
import MobileFilterDrawer  from "./components/MobileFilterDrawer";
import "./SearchResults.css";

const EMPTY_FILTERS = {
  categoryId: null, conditionId: null, sizeId: null, minPrice: "", maxPrice: "",
};

function useDebounce(value, delay = 500) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function FilterIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="11" y1="18" x2="13" y2="18"/>
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   SearchResults Page
═══════════════════════════════════════════════════════════════════════════ */
export default function SearchResults({ onAuth }) {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") || "";

  const [filters,    setFilters]    = useState(EMPTY_FILTERS);
  const [sort,       setSort]       = useState("default");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { conditions, sizes, loadMetaData } = useMetaData();
  const { categories } = useCategories();

  useEffect(() => { loadMetaData(); }, [loadMetaData]);
  useEffect(() => { setFilters(EMPTY_FILTERS); }, [query]);

  const debouncedMinPrice = useDebounce(filters.minPrice);
  const debouncedMaxPrice = useDebounce(filters.maxPrice);

  const { products, loading, loadingMore, error, pagination, loadMore, reload } = useProducts({
    search:       query,
    category_id:  filters.categoryId,
    condition_id: filters.conditionId,
    size_id:      filters.sizeId,
    min_price:    debouncedMinPrice,
    max_price:    debouncedMaxPrice,
  });

  const sorted = useMemo(() => {
    if (sort === "price-asc")  return [...products].sort((a, b) => a.price - b.price);
    if (sort === "price-desc") return [...products].sort((a, b) => b.price - a.price);
    if (sort === "popular")    return [...products].sort((a, b) => (b.likes ?? 0) - (a.likes ?? 0));
    return products;
  }, [products, sort]);

  const handleReset = useCallback(() => setFilters(EMPTY_FILTERS), []);

  const activeFilterCount = [
    filters.categoryId, filters.conditionId, filters.sizeId,
    filters.minPrice || filters.maxPrice,
  ].filter(Boolean).length;

  const sharedSidebarProps = {
    filters, onChange: setFilters, onReset: handleReset,
    totalCount: loading ? 0 : sorted.length, loading,
    categories, conditions, sizes,
  };

  return (
    <div className="sr">

      <div className="sr__breadcrumb">
        <Link to="/" className="sr__breadcrumb-link">Accueil</Link>
        <span className="sr__breadcrumb-sep">›</span>
        <span className="sr__breadcrumb-current">{query ? `"${query}"` : "Recherche"}</span>
      </div>

      <div className="sr__heading">
        <h1 className="sr__title">
          {query ? <>Résultats pour <em>"{query}"</em></> : "Tous les produits"}
        </h1>
        <button className="sr__mobile-filter-btn" onClick={() => setDrawerOpen(true)} aria-label="Ouvrir les filtres">
          <FilterIcon />
          Filters
          {activeFilterCount > 0 && <span className="sr__mobile-filter-badge">{activeFilterCount}</span>}
        </button>
      </div>

      <div className="sr__layout">
        <FilterSidebar {...sharedSidebarProps} />

        <div className="sr__main">
          {/* Sort bar */}
          <div className="sr__toolbar">
            <p className="sr__toolbar-count">
              {loading ? "Chargement…" : error ? "Impossible de charger les produits" : `${sorted.length} article${sorted.length !== 1 ? "s" : ""}`}
            </p>
            <div className="sr__toolbar-sort">
              <label htmlFor="sr-sort" className="sr__toolbar-sort-label">Trier :</label>
              <select id="sr-sort" className="sr__toolbar-sort-select" value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {/* Grid */}
          <div className="sr__grid" role="list" aria-busy={loading}>
            {loading ? (
              Array(12).fill(0).map((_, i) => <SkeletonCard key={i} />)
            ) : error ? (
              <div className="sr__empty sr__error" role="alert">
                <p className="sr__empty-icon">⚠️</p>
                <p className="sr__empty-title">Une erreur s'est produite</p>
                <p className="sr__empty-sub">{error}</p>
                <button className="sr__retry-btn" onClick={reload}>Réessayer</button>
              </div>
            ) : sorted.length === 0 ? (
              <div className="sr__empty" role="status">
                <p className="sr__empty-icon">🔍</p>
                <p className="sr__empty-title">Aucun résultat trouvé</p>
                <p className="sr__empty-sub">
                  {activeFilterCount > 0 ? "Essayez de supprimer certains filtres." : `Nothing matched "${query}". Try different keywords.`}
                </p>
                {activeFilterCount > 0 && (
                  <button className="sr__retry-btn" onClick={handleReset}>Effacer les filtres</button>
                )}
              </div>
            ) : (
              sorted.map((item, index) => (
                <div key={item.id} role="listitem">
                  <ProductCard item={item} delay={Math.min(index * 20, 200)} onAuth={onAuth} />
                </div>
              ))
            )}
          </div>

          {/* Pagination */}
          {!loading && !error && sorted.length > 0 && pagination.hasNext && (
            <div className="sr__pagination">
              <button
                className={`sr__load-more ${loadingMore ? "is-loading" : ""}`}
                onClick={loadMore} disabled={loadingMore}
              >
                {loadingMore
                  ? <><span className="sr__load-more-spinner" />Chargement…</>
                  : `Charger plus · Page ${pagination.currentPage} sur ${pagination.lastPage}`
                }
              </button>
            </div>
          )}

          {!loading && !error && sorted.length > 0 && !pagination.hasNext && (
            <p className="sr__end-note">Vous avez tout vu — {sorted.length} articles ✓</p>
          )}
        </div>
      </div>

      <MobileFilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        {...sharedSidebarProps}
      />
    </div>
  );
}
