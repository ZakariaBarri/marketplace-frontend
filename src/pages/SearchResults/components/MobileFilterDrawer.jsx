import { useEffect } from "react";
import FilterSidebar from "./FilterSidebar";

export default function MobileFilterDrawer({ open, onClose, filters, onChange, onReset, totalCount, loading, categories, conditions, sizes }) {
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <div className={`sr__drawer-backdrop ${open ? "is-open" : ""}`} onClick={onClose} />
      <div className={`sr__drawer ${open ? "is-open" : ""}`} role="dialog" aria-modal="true" aria-label="Filtres">
        <div className="sr__drawer-top">
          <span className="sr__drawer-handle" />
          <button className="sr__drawer-close" onClick={onClose} aria-label="Fermer les filtres">×</button>
        </div>
        <div className="sr__drawer-body">
          <FilterSidebar
            filters={filters} onChange={onChange} onReset={onReset}
            totalCount={totalCount} loading={loading}
            categories={categories} conditions={conditions} sizes={sizes}
          />
        </div>
        <div className="sr__drawer-footer">
          <button className="sr__drawer-apply" onClick={onClose}>
            Voir {totalCount} résultat{totalCount !== 1 ? "s" : ""}
          </button>
        </div>
      </div>
    </>
  );
}
