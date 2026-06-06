/* ─────────────────────────────────────────────────────────────────────────────
   constants/orders.js
   Single source of truth for all order-related status data.
   Shared by Orders page, OrderCard, StatusTimeline, StatusBanner, etc.
───────────────────────────────────────────────────────────────────────────── */

export const TIMELINE_STEPS = ["pending", "accepted", "shipped", "delivered"];

export const STEP_META = {
  pending:   { label: "Commande passée" },
  accepted:  { label: "Acceptée"        },
  shipped:   { label: "Expédiée"        },
  delivered: { label: "Livrée"          },
};

export const STATUS_CONFIG = {
  pending:         { label: "En attente",       cls: "status--pending"         },
  accepted:        { label: "Acceptée",         cls: "status--accepted"        },
  shipped:         { label: "Expédiée",         cls: "status--shipped"         },
  delivered:       { label: "Livrée",           cls: "status--delivered"       },
  cancelled:       { label: "Annulée",          cls: "status--cancelled"       },
  rejected:        { label: "Rejetée",          cls: "status--rejected"        },
  failed_delivery: { label: "Livraison échouée",cls: "status--failed"          },
  expired:         { label: "Expirée",          cls: "status--expired"         },
};

export const TERMINAL_STATUSES = new Set([
  "cancelled", "rejected", "failed_delivery", "expired",
]);

export const INACTIVE_STATUSES = new Set([
  "cancelled", "rejected", "failed_delivery", "expired",
]);

export const SHOWS_TIMELINE = new Set([
  "pending", "accepted", "shipped", "delivered",
]);

export const isTerminal = (s) => TERMINAL_STATUSES.has(s);
