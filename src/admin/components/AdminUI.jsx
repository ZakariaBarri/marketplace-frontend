/**
 * Shared Admin UI components
 * — StatCard, DataTable, Pagination, ConfirmModal,
 *   AdminToast, EmptyState, Spinner, Badge
 */
import { useEffect, useRef } from "react";
import "./AdminUI.css";

/* ── StatCard ────────────────────────────────────────────────────────────── */
export function StatCard({ label, value, icon, accent = false }) {
  return (
    <div className={`a-stat${accent ? " a-stat--accent" : ""}`}>
      <div className="a-stat__icon">{icon}</div>
      <div className="a-stat__body">
        <p className="a-stat__value">{value ?? "—"}</p>
        <p className="a-stat__label">{label}</p>
      </div>
    </div>
  );
}

/* ── DataTable ───────────────────────────────────────────────────────────── */
export function DataTable({ columns, rows, loading, emptyText = "Aucune donnée trouvée.", mobileColumns }) {
  // Columns to show in mobile card view (exclude "actions"-like last column from labels)
  const cardColumns = mobileColumns ?? columns;

  if (loading) {
    return (
      <>
        {/* Desktop table skeleton */}
        <div className="a-table-wrap">
          <table className="a-table">
            <thead>
              <tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr>
            </thead>
            <tbody>
              {Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c.key}><div className="a-table__skeleton" /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Mobile skeleton */}
        <div className="a-mobile-cards">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="a-mobile-card">
              <div className="a-table__skeleton" style={{ height: 12, marginBottom: 8 }} />
              <div className="a-table__skeleton" style={{ height: 12, width: "60%" }} />
            </div>
          ))}
        </div>
      </>
    );
  }

  if (!rows?.length) {
    return (
      <>
        <div className="a-table-wrap">
          <table className="a-table">
            <thead>
              <tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={columns.length} className="a-table__empty">{emptyText}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="a-mobile-cards">
          <p style={{ textAlign: "center", color: "#444", fontSize: 13, padding: "32px 0" }}>{emptyText}</p>
        </div>
      </>
    );
  }

  // Find the "actions" column (last column or one with key "actions")
  const actionsCol = columns.find((c) => c.key === "actions") ?? columns[columns.length - 1];
  const dataColumns = cardColumns.filter((c) => c.key !== "actions" && c !== actionsCol);

  return (
    <>
      {/* Desktop table */}
      <div className="a-table-wrap">
        <table className="a-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} style={c.width ? { width: c.width } : {}}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.id ?? i}>
                {columns.map((c) => (
                  <td key={c.key}>{c.render ? c.render(row) : row[c.key] ?? "—"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="a-mobile-cards">
        {rows.map((row, i) => (
          <div key={row.id ?? i} className="a-mobile-card">
            {dataColumns.map((c, ci) => (
              <div key={c.key} className={`a-mobile-card__row${ci === 0 ? " a-mobile-card__header" : ""}`}>
                <span className="a-mobile-card__label">{c.label}</span>
                <span className="a-mobile-card__value">
                  {c.render ? c.render(row) : row[c.key] ?? "—"}
                </span>
              </div>
            ))}
            {actionsCol && (
              <div className="a-mobile-card__actions">
                {actionsCol.render ? actionsCol.render(row) : null}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

/* ── Pagination ─────────────────────────────────────────────────────────── */
/**
 * Numbered pagination with smart windowing for large page counts.
 *
 * Props:
 *   current  — active page number (1-based)
 *   total    — total number of pages
 *   onChange — (page: number) => void
 *   loading  — bool; disables all buttons while a page is loading
 */
export function Pagination({ current, total, onChange, loading = false }) {
  if (total <= 1) return null;

  /**
   * Build the page number sequence with ellipsis ("…") for large ranges.
   * Always show: first, last, current, and up to 2 neighbours either side.
   * Gaps of >1 between shown numbers become "…".
   *
   * e.g. total=10, current=6 → [1, "…", 4, 5, 6, 7, 8, "…", 10]
   */
  function buildPages(cur, tot) {
    if (tot <= 7) {
      // Small enough — show every page
      return Array.from({ length: tot }, (_, i) => i + 1);
    }

    const delta = 2; // pages on each side of current
    const range = new Set([1, tot]);
    for (let i = Math.max(2, cur - delta); i <= Math.min(tot - 1, cur + delta); i++) {
      range.add(i);
    }

    const sorted = [...range].sort((a, b) => a - b);
    const result = [];
    let prev = 0;
    for (const p of sorted) {
      if (p - prev > 1) result.push("…");
      result.push(p);
      prev = p;
    }
    return result;
  }

  const pages = buildPages(current, total);

  return (
    <div className="a-pagination" aria-label="Pagination">
      {/* Previous */}
      <button
        className="a-pagination__btn a-pagination__btn--nav"
        disabled={current === 1 || loading}
        onClick={() => onChange(current - 1)}
        aria-label="Page précédente"
      >
        ←
      </button>

      {/* Numbered pages + ellipsis */}
      {pages.map((p, idx) =>
        p === "…" ? (
          <span key={`ellipsis-${idx}`} className="a-pagination__ellipsis">…</span>
        ) : (
          <button
            key={p}
            className={`a-pagination__btn${p === current ? " active" : ""}`}
            disabled={loading}
            onClick={() => p !== current && onChange(p)}
            aria-current={p === current ? "page" : undefined}
          >
            {p}
          </button>
        )
      )}

      {/* Next */}
      <button
        className="a-pagination__btn a-pagination__btn--nav"
        disabled={current === total || loading}
        onClick={() => onChange(current + 1)}
        aria-label="Page suivante"
      >
        →
      </button>
    </div>
  );
}

/* ── ConfirmModal ───────────────────────────────────────────────────────── */
export function ConfirmModal({ open, title, message, onConfirm, onCancel, loading }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (open) cancelRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div className="a-modal-backdrop" onClick={onCancel}>
      <div className="a-modal a-modal--sm" onClick={(e) => e.stopPropagation()}>
        <div className="a-modal__icon a-modal__icon--danger">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>
        <h3 className="a-modal__title">{title}</h3>
        <p className="a-modal__msg">{message}</p>
        <div className="a-modal__actions">
          <button
            ref={cancelRef}
            className="a-btn a-btn--ghost"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            className="a-btn a-btn--danger"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? <Spinner size={14} /> : "Supprimer"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── AdminToast ─────────────────────────────────────────────────────────── */
export function AdminToast({ toasts, onDismiss }) {
  return (
    <div className="a-toasts">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`a-toast a-toast--${t.type || "success"}`}
          onClick={() => onDismiss(t.id)}
        >
          <span className="a-toast__icon">
            {t.type === "error" ? "✕" : "✓"}
          </span>
          <span className="a-toast__msg">{t.message}</span>
        </div>
      ))}
    </div>
  );
}

/* ── useToast hook ──────────────────────────────────────────────────────── */
import { useState, useCallback } from "react";

export function useToast() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, addToast, dismissToast };
}

/* ── Spinner ─────────────────────────────────────────────────────────────── */
export function Spinner({ size = 20, color = "currentColor" }) {
  return (
    <svg
      className="a-spinner"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
    >
      <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
    </svg>
  );
}

/* ── Badge ───────────────────────────────────────────────────────────────── */
export function Badge({ children, variant = "default" }) {
  return <span className={`a-badge a-badge--${variant}`}>{children}</span>;
}

/* ── PageHeader ──────────────────────────────────────────────────────────── */
export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="a-page-header">
      <div>
        <h1 className="a-page-header__title">{title}</h1>
        {subtitle && <p className="a-page-header__sub">{subtitle}</p>}
      </div>
      {action && <div className="a-page-header__action">{action}</div>}
    </div>
  );
}

/* ── FormModal ───────────────────────────────────────────────────────────── */
export function FormModal({ open, title, onClose, children }) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="a-modal-backdrop" onClick={onClose}>
      <div
        className="a-modal a-modal--form"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="a-modal__head">
          <h3 className="a-modal__title">{title}</h3>
          <button className="a-modal__close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="a-modal__body">{children}</div>
      </div>
    </div>
  );
}

/* ── DetailModal ─────────────────────────────────────────────────────────── */
export function DetailModal({ open, title, onClose, children }) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="a-modal-backdrop" onClick={onClose}>
      <div
        className="a-modal a-modal--detail"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="a-modal__head">
          <h3 className="a-modal__title">{title}</h3>
          <button className="a-modal__close" onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="a-modal__body">{children}</div>
      </div>
    </div>
  );
}
