const PRICE_MAX = 2000;
const PRICE_PRESETS = [
  { label: "Moins de 25 MAD", min: "",    max: "25"  },
  { label: "25 – 50 MAD",     min: "25",  max: "50"  },
  { label: "50 – 100 MAD",    min: "50",  max: "100" },
  { label: "100 – 250 MAD",   min: "100", max: "250" },
  { label: "250+ MAD",         min: "250", max: ""    },
];

export default function PriceRangeFilter({ minPrice, maxPrice, onChange }) {
  const minVal = minPrice === "" ? 0         : Number(minPrice);
  const maxVal = maxPrice === "" ? PRICE_MAX : Number(maxPrice);

  const minPct = (minVal / PRICE_MAX) * 100;
  const maxPct = (maxVal / PRICE_MAX) * 100;

  const handleMinSlider = (e) => {
    const v = Math.min(Number(e.target.value), maxVal - 5);
    onChange(v === 0 ? "" : String(v), maxPrice);
  };
  const handleMaxSlider = (e) => {
    const v = Math.max(Number(e.target.value), minVal + 5);
    onChange(minPrice, v === PRICE_MAX ? "" : String(v));
  };

  const activePreset = PRICE_PRESETS.find(
    (p) => p.min === (minPrice ?? "") && p.max === (maxPrice ?? "")
  );

  return (
    <div className="sr__price-range">
      <div className="sr__price-presets">
        {PRICE_PRESETS.map((p) => (
          <button
            key={p.label}
            className={`sr__price-preset ${activePreset?.label === p.label ? "is-active" : ""}`}
            onClick={() =>
              activePreset?.label === p.label ? onChange("", "") : onChange(p.min, p.max)
            }
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="sr__slider-wrap">
        <div className="sr__slider-track">
          <div className="sr__slider-fill" style={{ left: `${minPct}%`, width: `${maxPct - minPct}%` }} />
        </div>
        <input type="range" min="0" max={PRICE_MAX} step="5" value={minVal} onChange={handleMinSlider} className="sr__slider sr__slider--min" />
        <input type="range" min="0" max={PRICE_MAX} step="5" value={maxVal} onChange={handleMaxSlider} className="sr__slider sr__slider--max" />
      </div>

      <div className="sr__price-row">
        <div className="sr__price-field">
          <label htmlFor="price-min" className="sr__price-label">Min (MAD)</label>
          <input id="price-min" type="number" min="0" placeholder="0" className="sr__price-input"
            value={minPrice} onChange={(e) => onChange(e.target.value, maxPrice)} />
        </div>
        <span className="sr__price-dash">–</span>
        <div className="sr__price-field">
          <label htmlFor="price-max" className="sr__price-label">Max (MAD)</label>
          <input id="price-max" type="number" min="0" placeholder="∞" className="sr__price-input"
            value={maxPrice} onChange={(e) => onChange(minPrice, e.target.value)} />
        </div>
      </div>

      {(minPrice || maxPrice) && (
        <p className="sr__price-display">
          {minPrice ? `${minPrice} MAD` : "0 MAD"} – {maxPrice ? `${maxPrice} MAD` : "Illimité"}
        </p>
      )}
    </div>
  );
}
