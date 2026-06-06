import { formatPrice } from "../../../utils/priceUtils";
import { INACTIVE_STATUSES } from "../../../constants/orders";

export default function OrderStats({ purchases, sales }) {
  /*const totalSpent = purchases
    .filter((o) => !INACTIVE_STATUSES.has(o.status))
    .reduce((sum, o) => sum + parseFloat(o.price || 0), 0);
  */
  const totalSpent = purchases
  .filter((o) => o.status === "delivered")
  .reduce((sum, o) => sum + parseFloat(o.price || 0), 0);

  const totalEarned = sales
    .filter((o) => o.status === "delivered")
    .reduce((sum, o) => sum + parseFloat(o.price || 0), 0);

  const activePurchases = purchases.filter(
    (o) => !INACTIVE_STATUSES.has(o.status) && o.status !== "delivered"
  ).length;

  return (
    <div className="orders-stats">
      <div className="orders-stat">
        <p className="orders-stat__value">{purchases.filter(p=>p.status==="delivered").length}</p>
        <p className="orders-stat__label">Achats</p>
      </div>
      <div className="orders-stat">
        <p className="orders-stat__value">{formatPrice(totalSpent)} MAD</p>
        <p className="orders-stat__label">Total dépensé</p>
      </div>
      <div className="orders-stat">
        <p className="orders-stat__value">{formatPrice(totalEarned)} MAD</p>
        <p className="orders-stat__label">Gagné</p>
      </div>
      <div className="orders-stat">
        <p className="orders-stat__value">{activePurchases}</p>
        <p className="orders-stat__label">En cours</p>
      </div>
    </div>
  );
}
