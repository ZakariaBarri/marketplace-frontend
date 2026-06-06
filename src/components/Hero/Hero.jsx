import { useRef, useState, useEffect } from "react";
import { SearchIcon } from "../icons/Icons";
import { useCategories } from "../../hooks/useCategories";
import "./Hero.css";

/* ─────────────────────────────────────────────────────────────────────────────
   Hero
   - Chips are loaded from GET /api/categories
   - Chips row is horizontally scrollable (no wrapping)
   - Arrow buttons appear when there is overflow
───────────────────────────────────────────────────────────────────────────── */

function Hero({ onChipSelect, activeChip, searchValue = "", onSearchChange }) {
  const { categories, loading: catsLoading } = useCategories();

  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", checkScroll, { passive: true });
    const ro = new ResizeObserver(checkScroll);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", checkScroll);
      ro.disconnect();
    };
  }, [categories]);

  const scroll = (dir) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 200, behavior: "smooth" });
  };

  return (
    <section className="hero" aria-label="Découvrir la mode de seconde main">

      {/* Eyebrow */}
      <p className="hero__eyebrow">
        <span className="hero__eyebrow-dot" aria-hidden="true" />
        Des milliers d'articles ajoutés chaque mois
      </p>

      {/* Headline */}
      <h1 className="hero__title">
        La mode de seconde main,<br />
        <em>qualité à petit prix.</em>
      </h1>

      {/* Search */}
      <div className="hero__search-row" role="search">
        <span className="hero__search-icon" aria-hidden="true">
          <SearchIcon />
        </span>
        <input
          className="hero__search-input"
          type="search"
          placeholder="Rechercher vestes, chaussures, marques…"
          aria-label="Rechercher des annonces"
          autoComplete="off"
          value={searchValue}
          onChange={(e) => onSearchChange?.(e.target.value)}
        />
      </div>

      {/* Category chips — horizontal scroll track */}
      <div className="hero__chips-wrapper">

        {/* Left arrow */}
        <button
          className={`hero__chips-arrow hero__chips-arrow--left ${canScrollLeft ? "is-visible" : ""}`}
          onClick={() => scroll(-1)}
          aria-label="Faire défiler les catégories à gauche"
          tabIndex={canScrollLeft ? 0 : -1}
        >
          ‹
        </button>

        {/* Scrollable list */}
        <div
          className="hero__chips"
          role="list"
          aria-label="Parcourir par catégorie"
          ref={scrollRef}
        >
          {catsLoading
            ? Array(8).fill(0).map((_, i) => (
                <span key={i} className="hero__chip hero__chip--skeleton" aria-hidden="true" />
              ))
            : categories.map((cat) => (
                <button
                  key={cat.id}
                  role="listitem"
                  className={`hero__chip ${activeChip === cat.name ? "is-active" : ""}`}
                  onClick={() => onChipSelect(cat.name === activeChip ? null : cat.name)}
                  aria-pressed={activeChip === cat.name}
                >
                  {cat.name}
                </button>
              ))
          }
        </div>

        {/* Right arrow */}
        <button
          className={`hero__chips-arrow hero__chips-arrow--right ${canScrollRight ? "is-visible" : ""}`}
          onClick={() => scroll(1)}
          aria-label="Faire défiler les catégories à droite"
          tabIndex={canScrollRight ? 0 : -1}
        >
          ›
        </button>

      </div>

    </section>
  );
}

export default Hero;
