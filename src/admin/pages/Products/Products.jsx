import { useEffect, useState, useCallback } from "react";
import { getProducts, deleteProduct, getProductById } from "../../api/adminApi";
import {
  DataTable,
  Pagination,
  ConfirmModal,
  AdminToast,
  useToast,
  Badge,
  PageHeader,
  DetailModal,
} from "../../components/AdminUI";
import "../../components/AdminUI.css";
import "./Products.css";

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function StatusBadge({ status }) {
  const map = { available: "success", sold: "danger", reserved: "warning" };
  return <Badge variant={map[status] || "default"}>{status || "—"}</Badge>;
}

export default function Products() {
  const [products,  setProducts]  = useState([]);
  const [meta,      setMeta]      = useState({ current_page: 1, last_page: 1, total: 0, per_page: 20 });
  const [loading,   setLoading]   = useState(true);
  const [page,      setPage]      = useState(1);
  const [search,    setSearch]    = useState("");

  const [delTarget,  setDelTarget]  = useState(null);
  const [delLoading, setDelLoading] = useState(false);

  const [detail,        setDetail]        = useState(null);
  const [detailOpen,    setDetailOpen]    = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const { toasts, addToast, dismissToast } = useToast();

  const load = useCallback(async (pg = 1) => {
    setLoading(true);
    const { data, error } = await getProducts(pg);
    if (error) {
      addToast(error, "error");
    } else {
      // Laravel paginated shape: { data: [], meta: { current_page, last_page, total }, links: {} }
      const list = Array.isArray(data?.data) ? data.data : [];
      setProducts(list);
      setMeta({
        current_page: data?.meta?.current_page ?? pg,
        last_page:    data?.meta?.last_page    ?? 1,
        total:        data?.meta?.total        ?? list.length,
        per_page:     data?.meta?.per_page     ?? 20,
      });
    }
    setLoading(false);
  }, [addToast]);

  useEffect(() => { load(page); }, [page, load]);

  const visible = search
    ? products.filter(
        (p) =>
          p.title?.toLowerCase().includes(search.toLowerCase()) ||
          p.category?.name?.toLowerCase().includes(search.toLowerCase()) ||
          p.seller?.name?.toLowerCase().includes(search.toLowerCase())
      )
    : products;

  async function handleView(product) {
    setDetailLoading(true);
    setDetailOpen(true);
    const { data, error } = await getProductById(product.id);
    setDetailLoading(false);
    if (error) {
      addToast(error, "error");
      setDetailOpen(false);
    } else {
      setDetail(data?.data ?? data ?? product);
    }
  }

  async function handleDelete() {
    if (!delTarget) return;
    setDelLoading(true);
    const { error } = await deleteProduct(delTarget.id);
    setDelLoading(false);
    if (error) {
      addToast(error, "error");
    } else {
      addToast(`Product "${delTarget.title}" deleted.`, "success");
      setDelTarget(null);
      load(page);
    }
  }

  const COLUMNS = [
    { key: "id", label: "ID", width: 60, render: (r) => <span className="a-id">#{r.id}</span> },
    {
      key: "title",
      label: "Produit",
      render: (r) => (
        <div className="prod-cell">
          <div className="prod-img">
            {r.main_image ? (
              <img src={r.main_image} alt={r.title} />
            ) : (
              <span>?</span>
            )}
          </div>
          <span className="prod-title">{r.title}</span>
        </div>
      ),
    },
    {
      key: "price",
      label: "Prix",
      render: (r) => <span className="a-mono">${parseFloat(r.price || 0).toFixed(2)}</span>,
    },
    {
      key: "status",
      label: "Statut",
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "category",
      label: "Catégorie",
      render: (r) => r.category?.name || "—",
    },
    {
      key: "seller",
      label: "Vendeur",
      render: (r) => r.seller?.name || "—",
    },
    { key: "created_at", label: "Ajouté le", render: (r) => formatDate(r.created_at) },
    {
      key: "actions",
      label: "",
      width: 90,
      render: (r) => (
        <div className="a-actions">
          <button className="a-action-btn a-action-btn--view" title="Voir" onClick={() => handleView(r)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
          <button className="a-action-btn a-action-btn--delete" title="Supprimer" onClick={() => setDelTarget(r)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            </svg>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Produits"
        subtitle={`${meta.total ?? products.length} produits au total`}
        action={
          <div className="a-search">
            <svg className="a-search__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              placeholder="Rechercher des produits…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        }
      />

      <div className="a-card">
        <DataTable columns={COLUMNS} rows={visible} loading={loading} emptyText="Aucun produit trouvé." />
        <Pagination current={meta.current_page} total={meta.last_page} onChange={setPage} loading={loading} />
      </div>

      {/* Delete confirm */}
      <ConfirmModal
        open={!!delTarget}
        title="Supprimer le produit"
        message={`Supprimer "${delTarget?.title}" ? Cette action est irréversible.`}
        onConfirm={handleDelete}
        onCancel={() => setDelTarget(null)}
        loading={delLoading}
      />

      {/* Detail modal */}
      <DetailModal
        open={detailOpen}
        title="Détails du produit"
        onClose={() => { setDetailOpen(false); setDetail(null); }}
      >
        {detailLoading ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "#555" }}>Chargement…</div>
        ) : detail ? (
          <div>
            {/* Image */}
            {detail.main_image && (
              <div className="prod-detail-img">
                <img src={detail.main_image} alt={detail.title} />
              </div>
            )}
            <div className="a-detail-grid" style={{ marginTop: 16 }}>
              <div className="a-detail-item a-detail-item--full">
                <p className="a-detail-item__label">Titre</p>
                <p className="a-detail-item__value" style={{ color: "#e8e8e8", fontWeight: 600 }}>{detail.title}</p>
              </div>
              <div className="a-detail-item">
                <p className="a-detail-item__label">Prix</p>
                <p className="a-detail-item__value a-mono">${parseFloat(detail.price || 0).toFixed(2)}</p>
              </div>
              <div className="a-detail-item">
                <p className="a-detail-item__label">Statut</p>
                <p className="a-detail-item__value"><StatusBadge status={detail.status} /></p>
              </div>
              <div className="a-detail-item">
                <p className="a-detail-item__label">Catégorie</p>
                <p className="a-detail-item__value">{detail.category?.name || "—"}</p>
              </div>
              <div className="a-detail-item">
                <p className="a-detail-item__label">Commandes</p>
                <p className="a-detail-item__value">{detail.orders_count ?? 0}</p>
              </div>
              <div className="a-detail-item a-detail-item--full" style={{ marginTop: 4, paddingTop: 14, borderTop: "1px solid #1e1e1e" }}>
                <p className="a-detail-item__label">Vendeur</p>
                <div style={{ marginTop: 6 }}>
                  <p style={{ color: "#ccc", fontWeight: 600, fontSize: 13 }}>{detail.seller?.name}</p>
                  <p style={{ color: "#666", fontSize: 12, marginTop: 2 }}>{detail.seller?.email}</p>
                  <p style={{ color: "#555", fontSize: 11, marginTop: 4 }}>
                    Note : {detail.seller?.seller_rating_avg} ({detail.seller?.seller_rating_count} avis)
                  </p>
                </div>
              </div>
              <div className="a-detail-item">
                <p className="a-detail-item__label">Ajouté le</p>
                <p className="a-detail-item__value">{formatDate(detail.created_at)}</p>
              </div>
            </div>
          </div>
        ) : null}
      </DetailModal>

      <AdminToast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
