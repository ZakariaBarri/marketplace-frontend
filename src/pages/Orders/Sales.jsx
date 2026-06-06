import { useNavigate } from "react-router-dom";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useSales } from "../../hooks/useOrders";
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

export default function Sales() {
  const navigate = useNavigate();
  const { currentUser } = useMarketplace();
  const { sales, loading, error, refetch } = useSales(currentUser);

  const pendingSalesCount = sales.filter((o) => ["pending", "accepted"].includes(o.status)).length;

  const totalEarned = sales
    .filter((o) => o.status === "delivered")
    .reduce((sum, o) => sum + parseFloat(o.price || 0), 0);

  return (
    <div className="orders-page">
      <div className="orders-page__inner">

        <div className="orders-page__header">
          <div className="orders-page__title-row">
            <OrdersIcon />
            <h1 className="orders-page__title">Commandes reçues</h1>
          </div>

          {sales.length > 0 && (
            <div className="orders-stats">
              <div className="orders-stat">
                <p className="orders-stat__value">{sales.filter(s => s.status === "delivered").length}</p>
                <p className="orders-stat__label">Livrées</p>
              </div>
              <div className="orders-stat">
                <p className="orders-stat__value">{sales.filter(s => !["delivered","cancelled","rejected"].includes(s.status)).length}</p>
                <p className="orders-stat__label">En cours</p>
              </div>
              <div className="orders-stat">
                <p className="orders-stat__value">{totalEarned.toFixed(0)} MAD</p>
                <p className="orders-stat__label">Total gagné</p>
              </div>
              {pendingSalesCount > 0 && (
                <div className="orders-stat">
                  <p className="orders-stat__value orders-stat__value--alert">{pendingSalesCount}</p>
                  <p className="orders-stat__label">Action requise</p>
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
        ) : sales.length === 0 ? (
          <div className="orders-empty">
            <p className="orders-empty__icon">🏷️</p>
            <p className="orders-empty__title">Aucune vente pour l'instant</p>
            <p className="orders-empty__sub">Mettez un article en vente pour commencer à gagner.</p>
            <button className="orders-empty__cta" onClick={() => navigate("/profil")}>
              Mettre en vente
            </button>
          </div>
        ) : (
          <div className="orders-list">
            {sales.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                isSaleView={true}
                onRefetch={refetch}
              />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
