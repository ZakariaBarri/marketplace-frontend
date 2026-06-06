import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useOrders }      from "../../hooks/useOrders";
import { OrdersIcon }     from "../../components/icons/Icons";
import OrderCard          from "./components/OrderCard";
import OrderStats         from "./components/OrderStats";
import "./Orders.css";

/* ── Loading skeleton ─────────────────────────────────────────────────────── */
function OrdersSkeleton() {
  return (
    <div className="orders-list">
      {[1, 2, 3].map((i) => (
        <div key={i} className="order-card order-card--skeleton">
          <div className="order-card__img-wrap skeleton" />
          <div className="order-card__info">
            <div className="skeleton" style={{ height: 18, width: "60%", borderRadius: 6, marginBottom: 10 }} />
            <div className="skeleton" style={{ height: 13, width: "40%", borderRadius: 6, marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 13, width: "80%", borderRadius: 6 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Orders Page — coordinator only. All sub-UI lives in ./components/
═══════════════════════════════════════════════════════════════════════════ */
export default function Orders() {
  const [activeTab, setActiveTab] = useState("purchases");
  const navigate = useNavigate();
  const { currentUser } = useMarketplace();
  const { purchases, sales, loading, error, refetch } = useOrders(currentUser);

  const shown = activeTab === "purchases" ? purchases : sales;

  const pendingSalesCount    = sales.filter((o) => ["pending", "accepted"].includes(o.status)).length;
  const awaitingConfirmCount = purchases.filter((o) => o.status === "shipped").length;

  return (
    <div className="orders-page">
      <div className="orders-page__inner">

        <div className="orders-page__header">
          <div className="orders-page__title-row">
            <OrdersIcon />
            <h1 className="orders-page__title">Commandes</h1>
          </div>

          {(purchases.length > 0 || sales.length > 0) && (
            <OrderStats purchases={purchases} sales={sales} />
          )}

          <div className="orders-tabs" role="tablist">
            <button
              role="tab"
              className={`orders-tab ${activeTab === "purchases" ? "is-active" : ""}`}
              aria-selected={activeTab === "purchases"}
              onClick={() => setActiveTab("purchases")}
            >
              Mes commandes
              {purchases.length > 0 && <span className="orders-tab__count">{purchases.length}</span>}
              {awaitingConfirmCount > 0 && <span className="orders-tab__alert" aria-label="Action requise">!</span>}
            </button>
            <button
              role="tab"
              className={`orders-tab ${activeTab === "sales" ? "is-active" : ""}`}
              aria-selected={activeTab === "sales"}
              onClick={() => setActiveTab("sales")}
            >
              Commandes reçues
              {sales.length > 0 && <span className="orders-tab__count">{sales.length}</span>}
              {pendingSalesCount > 0 && <span className="orders-tab__alert" aria-label="Action requise">!</span>}
            </button>
          </div>
        </div>

        {error && (
          <div className="orders-error" role="alert">
            <span>{error}</span>
            <button onClick={refetch} className="orders-error__retry">Réessayer</button>
          </div>
        )}

        {loading ? (
          <OrdersSkeleton />
        ) : shown.length === 0 ? (
          <div className="orders-empty">
            <p className="orders-empty__icon">{activeTab === "purchases" ? "🛍️" : "🏷️"}</p>
            <p className="orders-empty__title">
              {activeTab === "purchases" ? "Aucun achat pour l'instant" : "Aucune vente pour l'instant"}
            </p>
            <p className="orders-empty__sub">
              {activeTab === "purchases"
                ? "Parcourez le fil et achetez quelque chose qui vous plaît."
                : "Mettez un article en vente pour commencer à gagner."}
            </p>
            <button
              className="orders-empty__cta"
              onClick={() => navigate(activeTab === "purchases" ? "/" : "/profil")}
            >
              {activeTab === "purchases" ? "Parcourir les articles" : "Mettre en vente"}
            </button>
          </div>
        ) : (
          <div className="orders-list">
            {shown.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                isSaleView={activeTab === "sales"}
                onRefetch={refetch}
              />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
