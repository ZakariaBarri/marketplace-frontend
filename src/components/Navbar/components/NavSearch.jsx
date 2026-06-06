import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { SearchIcon } from "../../icons/Icons";
import { resolveImage, onImgError } from "../../../utils/imageUtils";
import { formatPrice }  from "../../../utils/priceUtils";
import { getProducts }  from "../../../services/productService.js";
import { ClockIcon }    from "./NavbarIcons";

const RECENT_KEY = "thrift_recent_searches";
const MAX_RECENT = 5;

function getRecent() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch { return []; }
}
function saveRecent(query) {
  if (!query.trim()) return;
  const prev = getRecent().filter((q) => q !== query);
  localStorage.setItem(RECENT_KEY, JSON.stringify([query, ...prev].slice(0, MAX_RECENT)));
}
function removeRecent(query) {
  localStorage.setItem(RECENT_KEY, JSON.stringify(getRecent().filter((q) => q !== query)));
}

/* ── SearchDropdown ──────────────────────────────────────────────────────── */
function SearchDropdown({ query, results, loading, onSelect, onClearRecent, recent, focusedIdx }) {
  const showRecent  = !query && recent.length > 0;
  const showResults = !!query && (loading || results.length > 0);
  const showEmpty   = !!query && !loading && results.length === 0;

  if (!showRecent && !showResults && !showEmpty) return null;

  return (
    <div className="nav__search-dropdown" role="listbox" aria-label="Suggestions de recherche">

      {showRecent && (
        <div className="nav__search-section">
          <div className="nav__search-section-header">
            <span>Recherches récentes</span>
            <button className="nav__search-clear-all" onClick={() => {
              localStorage.removeItem(RECENT_KEY);
              onClearRecent();
            }}>Tout effacer</button>
          </div>
          {recent.map((q, i) => (
            <div
              key={q}
              className={`nav__search-item nav__search-item--recent ${focusedIdx === i ? "is-focused" : ""}`}
              role="option" tabIndex={0} aria-selected={false}
              onClick={() => onSelect(q)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(q); } }}
            >
              <span className="nav__search-item-icon nav__search-item-icon--clock"><ClockIcon /></span>
              <span className="nav__search-item-text">{q}</span>
              <button
                className="nav__search-item-remove"
                onClick={(e) => { e.stopPropagation(); removeRecent(q); onClearRecent(); }}
                aria-label={`Supprimer ${q}`}
              >×</button>
            </div>
          ))}
        </div>
      )}

      {showResults && (
        <div className="nav__search-section">
          {loading ? (
            <div className="nav__search-skeleton">
              {[1, 2, 3].map((i) => <div key={i} className="nav__search-skel-row skeleton" />)}
            </div>
          ) : (
            <>
              <div className="nav__search-section-header">
                <span>{results.length} résultat{results.length !== 1 ? "s" : ""}</span>
              </div>
              {results.map((item, i) => (
                <button
                  key={item.id}
                  className={`nav__search-item nav__search-item--product ${focusedIdx === i ? "is-focused" : ""}`}
                  role="option"
                  onClick={() => onSelect(null, item)}
                >
                  <img src={resolveImage(item)} alt={item.title} className="nav__search-item-img" onError={onImgError} />
                  <div className="nav__search-item-meta">
                    <span className="nav__search-item-title">{item.title}</span>
                    <span className="nav__search-item-price">{formatPrice(item.price)} MAD</span>
                  </div>
                  {item.condition && <span className="nav__search-item-badge">{item.condition}</span>}
                </button>
              ))}
            </>
          )}
        </div>
      )}

      {showEmpty && (
        <div className="nav__search-empty">
          <span className="nav__search-empty-icon">🔍</span>
          <p>Aucun résultat pour <strong>"{query}"</strong></p>
        </div>
      )}
    </div>
  );
}

/* ── NavSearch ───────────────────────────────────────────────────────────── */
export default function NavSearch() {
  const [query,      setQuery]      = useState("");
  const [focused,    setFocused]    = useState(false);
  const [results,    setResults]    = useState([]);
  const [loading,    setLoading]    = useState(false);
  const [recent,     setRecent]     = useState(getRecent);
  const [focusedIdx, setFocusedIdx] = useState(-1);
  const [open,       setOpen]       = useState(false);

  const inputRef    = useRef(null);
  const wrapRef     = useRef(null);
  const debounceRef = useRef(null);
  const navigate    = useNavigate();

  useEffect(() => {
    const handler = (e) => {
      if (!wrapRef.current?.contains(e.target)) { setOpen(false); setFocused(false); }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (!query.trim()) { setResults([]); setLoading(false); return; }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      const { data } = await getProducts(1, { search: query.trim() });
      setResults((data || []).slice(0, 6));
      setLoading(false);
    }, 350);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const showDropdown = open && (query || recent.length > 0);

  const handleSelect = useCallback((q, product) => {
    if (product) {
      saveRecent(product.title);
      setOpen(false); setQuery("");
      navigate(`/produit/${product.id}`);
    } else if (q) {
      saveRecent(q);
      setQuery(""); setOpen(false);
      navigate(`/recherche?q=${encodeURIComponent(q.trim())}`);
    }
    setFocusedIdx(-1);
  }, [navigate]);

  const handleSubmit = useCallback(() => {
    if (!query.trim()) return;
    saveRecent(query.trim());
    setOpen(false);
    navigate(`/recherche?q=${encodeURIComponent(query.trim())}`);
    setQuery("");
    inputRef.current?.blur();
  }, [query, navigate]);

  const allItems = query ? results : recent;
  const handleKeyDown = useCallback((e) => {
    if (!open) return;
    if (e.key === "ArrowDown")  { e.preventDefault(); setFocusedIdx((i) => Math.min(i + 1, allItems.length - 1)); }
    else if (e.key === "ArrowUp")   { e.preventDefault(); setFocusedIdx((i) => Math.max(i - 1, -1)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (focusedIdx >= 0 && allItems[focusedIdx]) {
        query ? handleSelect(null, allItems[focusedIdx]) : handleSelect(allItems[focusedIdx]);
      } else { handleSubmit(); }
    } else if (e.key === "Escape") { setOpen(false); inputRef.current?.blur(); }
  }, [open, allItems, focusedIdx, query, handleSelect, handleSubmit]);

  return (
    <div
      ref={wrapRef}
      className={`nav__search ${focused ? "nav__search--focused" : ""} ${showDropdown ? "nav__search--open" : ""}`}
      role="search"
    >
      <span className="nav__search-icon" aria-hidden="true"><SearchIcon /></span>
      <input
        ref={inputRef}
        className="nav__search-input"
        type="search"
        placeholder="Rechercher marques, styles, tailles…"
        aria-label="Rechercher des articles"
        aria-autocomplete="list"
        aria-expanded={showDropdown}
        value={query}
        onChange={(e) => { setQuery(e.target.value); setFocusedIdx(-1); }}
        onFocus={() => { setFocused(true); setOpen(true); setRecent(getRecent()); }}
        onKeyDown={handleKeyDown}
        autoComplete="off"
      />
      {query && (
        <button
          className="nav__search-clear"
          onClick={() => { setQuery(""); setResults([]); setFocusedIdx(-1); inputRef.current?.focus(); }}
          aria-label="Effacer la recherche"
          tabIndex={-1}
        >×</button>
      )}
      {showDropdown && (
        <SearchDropdown
          query={query} results={results} loading={loading}
          onSelect={handleSelect} onClearRecent={() => setRecent(getRecent())}
          recent={recent} focusedIdx={focusedIdx}
        />
      )}
    </div>
  );
}
