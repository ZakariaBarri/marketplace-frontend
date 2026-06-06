import { useNavigate } from "react-router-dom";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useOrders, usePurchases } from "../../hooks/useOrders";
import { OrdersIcon }     from "../../components/icons/Icons";
import OrderCard          from "./components/OrderCard";
import "./Orders.css";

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

export default function Purchases() {
  const navigate = useNavigate();
  const { currentUser } = useMarketplace();
  const { purchases, loading, error, refetch } = usePurchases(currentUser);

  const awaitingConfirmCount = purchases.filter((o) => o.status === "shipped").length;

  const totalSpent = purchases
    .filter((o) => o.status === "delivered")
    .reduce((sum, o) => sum + parseFloat(o.price || 0), 0);

  return (
    <div className="orders-page">
      <div className="orders-page__inner">

        <div className="orders-page__header">
          <div className="orders-page__title-row">
            <OrdersIcon />
            <h1 className="orders-page__title">Mes commandes</h1>
          </div>

          {purchases.length > 0 && (
            <div className="orders-stats">
              <div className="orders-stat">
                <p className="orders-stat__value">{purchases.filter(p => p.status === "delivered").length}</p>
                <p className="orders-stat__label">Livrés</p>
              </div>
              <div className="orders-stat">
                <p className="orders-stat__value">{purchases.filter(p => !["delivered","cancelled","rejected"].includes(p.status)).length}</p>
                <p className="orders-stat__label">En cours</p>
              </div>
              <div className="orders-stat">
                <p className="orders-stat__value">{totalSpent.toFixed(0)} MAD</p>
                <p className="orders-stat__label">Total dépensé</p>
              </div>
              {awaitingConfirmCount > 0 && (
                <div className="orders-stat">
                  <p className="orders-stat__value orders-stat__value--alert">{awaitingConfirmCount}</p>
                  <p className="orders-stat__label">À confirmer</p>
                </div>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="orders-error" role="alert">
            <span>{error}</span>
            <button onClick={refetch} className="orders-error__retry">Réessayer</button>
          </div>
        )}

        {loading ? (
          <OrdersSkeleton />
        ) : purchases.length === 0 ? (
          <div className="orders-empty">
            <p className="orders-empty__icon">🛍️</p>
            <p className="orders-empty__title">Aucun achat pour l'instant</p>
            <p className="orders-empty__sub">Parcourez le fil et achetez quelque chose qui vous plaît.</p>
            <button className="orders-empty__cta" onClick={() => navigate("/")}>
              Parcourir les articles
            </button>
          </div>
        ) : (
          <div className="orders-list">
            {purchases.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                isSaleView={false}
                onRefetch={refetch}
              />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
