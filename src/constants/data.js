/* ─────────────────────────────────────────────────────────────────────────────
   constants/data.js — Static UI constants
   Mock seed data removed — all product data comes from the real API.
───────────────────────────────────────────────────────────────────────────── */

export const TABS = [
  { key: "all",         label: "Tout"        },
  { key: "trending",    label: "🔥 Tendances"  },
  { key: "recommended", label: "🧡 Pour vous"  },
  { key: "new",         label: "🆕 Nouveautés" },
  { key: "nearby",      label: "📍 À proximité"},
];

export const CONDITION_CLASS = {
  1: "card__badge--likenew",
  2: "card__badge--verygood",
  3: "card__badge--good",
  4: "card__badge--vintage",
};

export const CHIPS = ["Jackets", "Sneakers", "Vintage", "Dresses", "Under 40 MAD"];

export const SORT_OPTIONS = [
  { value: "default",    label: "Plus récents"    },
  { value: "price-asc",  label: "Prix : croissant" },
  { value: "price-desc", label: "Prix : décroissant" },
  { value: "popular",    label: "Plus aimés"       },
];
