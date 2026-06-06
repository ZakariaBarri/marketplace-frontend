import PriceRangeFilter from "./PriceRangeFilter";

export default function FilterSidebar({ filters, onChange, onReset, totalCount, loading, categories, conditions, sizes }) {
  const set = (key, value) => onChange({ ...filters, [key]: value });

  const activeCount = [
    filters.categoryId,
    filters.conditionId,
    filters.sizeId,
    filters.minPrice || filters.maxPrice,
  ].filter(Boolean).length;

  return (
    <aside className="sr__sidebar" aria-label="Filtres">
      <div className="sr__sidebar-header">
        <h2 className="sr__sidebar-title">Filtres</h2>
        {activeCount > 0 && (
          <button className="sr__sidebar-reset" onClick={onReset}>
            Clear all ({activeCount})
          </button>
        )}
      </div>

      <p className="sr__sidebar-count">
        {loading ? "Chargement…" : `${totalCount} résultat${totalCount !== 1 ? "s" : ""}`}
      </p>

      {/* Category */}
      <FilterGroup label="Catégorie">
        <button className={`sr__filter-chip ${!filters.categoryId ? "is-active" : ""}`} onClick={() => set("categoryId", null)}>
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            className={`sr__filter-chip ${filters.categoryId === cat.id ? "is-active" : ""}`}
            onClick={() => set("categoryId", filters.categoryId === cat.id ? null : cat.id)}
          >{cat.name}</button>
        ))}
      </FilterGroup>

      {/* Condition */}
      <FilterGroup label="État">
        {conditions.map((c) => (
          <button
            key={c.id}
            className={`sr__filter-chip ${filters.conditionId === c.id ? "is-active" : ""}`}
            onClick={() => set("conditionId", filters.conditionId === c.id ? null : c.id)}
          >{c.name}</button>
        ))}
      </FilterGroup>

      {/* Size */}
      <FilterGroup label="Taille">
        {sizes.map((s) => (
          <button
            key={s.id}
            className={`sr__filter-chip ${filters.sizeId === s.id ? "is-active" : ""}`}
            onClick={() => set("sizeId", filters.sizeId === s.id ? null : s.id)}
          >{s.name}</button>
        ))}
      </FilterGroup>

      {/* Price */}
      <div className="sr__filter-group">
        <h3 className="sr__filter-label">Prix</h3>
        <PriceRangeFilter
          minPrice={filters.minPrice}
          maxPrice={filters.maxPrice}
          onChange={(min, max) => onChange({ ...filters, minPrice: min, maxPrice: max })}
        />
      </div>
    </aside>
  );
}

function FilterGroup({ label, children }) {
  return (
    <div className="sr__filter-group">
      <h3 className="sr__filter-label">{label}</h3>
      <div className="sr__filter-list">{children}</div>
    </div>
  );
}
