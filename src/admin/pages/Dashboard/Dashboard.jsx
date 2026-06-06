import { useEffect, useState } from "react";
import { getDashboard } from "../../api/adminApi";
import {
  StatCard,
  DataTable,
  Badge,
  PageHeader,
  Spinner,
} from "../../components/AdminUI";
import "../../components/AdminUI.css";
import "./Dashboard.css";

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const ORDER_COLUMNS = [
  { key: "id", label: "N° Commande", width: 90, render: (r) => <span className="a-id">#{r.id}</span> },
  {
    key: "status",
    label: "Statut",
    render: (r) => (
      <Badge variant={r.status === "pending" ? "warning" : r.status === "delivered" ? "success" : "info"}>
        {r.status}
      </Badge>
    ),
  },
  {
    key: "price",
    label: "Prix",
    render: (r) => <span className="a-mono">${parseFloat(r.price).toFixed(2)}</span>,
  },
  { key: "product_id", label: "Produit", render: (r) => `#${r.product_id}` },
  { key: "buyer_id",   label: "Acheteur",   render: (r) => `Utilisateur n°${r.buyer_id}` },
  { key: "seller_id",  label: "Vendeur",  render: (r) => `Utilisateur n°${r.seller_id}` },
  { key: "created_at", label: "Date",    render: (r) => formatDate(r.created_at) },
];

export default function Dashboard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getDashboard().then(({ data: d, error: e }) => {
      if (cancelled) return;
      if (e) setError(e);
      else setData(d);
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="dash-loading">
        <Spinner size={28} color="#e07550" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="a-error-box">
        Impossible de charger le tableau de bord : {error}
      </div>
    );
  }

  const stats = [
    {
      label: "Total utilisateurs",
      value: data?.total_users,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
    },
    {
      label: "Total produits",
      value: data?.total_products,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      ),
    },
    {
      label: "Total commandes",
      value: data?.total_orders,
      accent: true,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
          <rect x="9" y="3" width="6" height="4" rx="1" />
          <line x1="9" y1="12" x2="15" y2="12" />
          <line x1="9" y1="16" x2="12" y2="16" />
        </svg>
      ),
    },
    {
      label: "Commandes en attente",
      value: data?.pending_orders,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      ),
    },
    {
      label: "Commandes livrées",
      value: data?.delivered_orders,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ),
    },
    {
      label: "Catégories",
      value: data?.total_categories,
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
        </svg>
      ),
    },
  ];

  return (
    <div className="dash">
      <PageHeader
        title="Tableau de bord"
        subtitle={`Aperçu de votre marketplace · ${new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`}
      />

      {/* Stats grid */}
      <div className="dash-stats">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      {/* Latest orders */}
      <div className="a-card" style={{ marginTop: 28 }}>
        <div className="a-card__header">
          <p className="a-card__title">Dernières commandes</p>
          <Badge variant="warning">{data?.latest_orders?.length ?? 0} orders</Badge>
        </div>
        <DataTable
          columns={ORDER_COLUMNS}
          rows={data?.latest_orders ?? []}
          loading={false}
          emptyText="Aucune commande pour l'instant."
        />
      </div>
    </div>
  );
}
