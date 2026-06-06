const MESSAGES = {
  cancelled: {
    icon: "✕",
    cls:  "order-banner--cancelled",
    buyer:  "Cette commande a été annulée.",
    seller: "Cette commande a été annulée.",
  },
  rejected: {
    icon: "✕",
    cls:  "order-banner--rejected",
    buyer:  "Votre commande a été rejetée par le vendeur.",
    seller: "Vous avez rejeté cette commande.",
  },
  failed_delivery: {
    icon: "⚠",
    cls:  "order-banner--failed",
    buyer:  "La livraison a échoué. Veuillez contacter le vendeur.",
    seller: "La livraison a échoué pour cette commande.",
  },
  expired: {
    icon: "⏱",
    cls:  "order-banner--expired",
    buyer:  "Cette commande a expiré.",
    seller: "Cette commande a expiré.",
  },
};

export default function StatusBanner({ status, isSaleView }) {
  const cfg = MESSAGES[status];
  if (!cfg) return null;

  return (
    <div className={`order-banner ${cfg.cls}`} role="alert">
      <span className="order-banner__icon">{cfg.icon}</span>
      <span>{isSaleView ? cfg.seller : cfg.buyer}</span>
    </div>
  );
}
