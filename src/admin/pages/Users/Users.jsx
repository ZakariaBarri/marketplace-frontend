import { useEffect, useState, useCallback } from "react";
import { getUsers, deleteUser, getUserById } from "../../api/adminApi";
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
import "./Users.css";

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function RoleChip({ role }) {
  if (role === "admin") return <Badge variant="admin">Administrateur</Badge>;
  return <Badge variant="default">Utilisateur</Badge>;
}

export default function Users() {
  const [users,       setUsers]       = useState([]);
  const [meta,        setMeta]        = useState({ current_page: 1, last_page: 1 });
  const [loading,     setLoading]     = useState(true);
  const [page,        setPage]        = useState(1);
  const [search,      setSearch]      = useState("");
  const [searchInput, setSearchInput] = useState("");

  // Delete state
  const [delTarget, setDelTarget] = useState(null);
  const [delLoading, setDelLoading] = useState(false);

  // Detail modal
  const [detailUser, setDetailUser]   = useState(null);
  const [detailOpen, setDetailOpen]   = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const { toasts, addToast, dismissToast } = useToast();

  const load = useCallback(async (pg = 1) => {
    setLoading(true);
    const { data, error } = await getUsers(pg);
    if (error) {
      addToast(error, "error");
    } else {
      const list = data?.data ?? data ?? [];
      setUsers(Array.isArray(list) ? list : []);
      setMeta({
        current_page: data?.current_page ?? pg,
        last_page:    data?.last_page    ?? 1,
      });
    }
    setLoading(false);
  }, [addToast]);

  useEffect(() => { load(page); }, [page, load]);

  // Local search filter
  const visible = search
    ? users.filter(
        (u) =>
          u.name?.toLowerCase().includes(search.toLowerCase()) ||
          u.email?.toLowerCase().includes(search.toLowerCase())
      )
    : users;

  async function handleView(user) {
    setDetailLoading(true);
    setDetailOpen(true);
    const { data, error } = await getUserById(user.id);
    setDetailLoading(false);
    if (error) {
      addToast(error, "error");
      setDetailOpen(false);
    } else {
      setDetailUser(data?.data ?? data ?? user);
    }
  }

  async function handleDelete() {
    if (!delTarget) return;
    setDelLoading(true);
    const { error } = await deleteUser(delTarget.id);
    setDelLoading(false);
    if (error) {
      addToast(error, "error");
    } else {
      addToast(`User "${delTarget.name}" deleted.`, "success");
      setDelTarget(null);
      load(page);
    }
  }

  const COLUMNS = [
    {
      key: "id",
      label: "ID",
      width: 60,
      render: (r) => <span className="a-id">#{r.id}</span>,
    },
    {
      key: "name",
      label: "Nom",
      render: (r) => (
        <div className="usr-name-cell">
          <div className="usr-avatar" style={{ background: "#2a2010" }}>
            {r.name?.[0]?.toUpperCase() ?? "?"}
          </div>
          <span>{r.name}</span>
        </div>
      ),
    },
    { key: "email", label: "E-mail", render: (r) => <span className="usr-email">{r.email}</span> },
    { key: "phone", label: "Téléphone", render: (r) => r.phone || "—" },
    { key: "role",  label: "Rôle",  render: (r) => <RoleChip role={r.role} /> },
    { key: "created_at", label: "Inscription", render: (r) => formatDate(r.created_at) },
    {
      key: "actions",
      label: "",
      width: 90,
      render: (r) => (
        <div className="a-actions">
          <button
            className="a-action-btn a-action-btn--view"
            title="Voir les détails"
            onClick={() => handleView(r)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
          <button
            className="a-action-btn a-action-btn--delete"
            title="Supprimer l'utilisateur"
            onClick={() => setDelTarget(r)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
            </svg>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Utilisateurs"
        subtitle={`${users.length} utilisateurs chargés`}
        action={
          <div className="a-search">
            <svg className="a-search__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              placeholder="Rechercher des utilisateurs…"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setSearch(e.target.value);
              }}
            />
          </div>
        }
      />

      <div className="a-card">
        <DataTable columns={COLUMNS} rows={visible} loading={loading} emptyText="Aucun utilisateur trouvé." />
        <Pagination current={meta.current_page} total={meta.last_page} onChange={setPage} />
      </div>

      {/* Delete confirm */}
      <ConfirmModal
        open={!!delTarget}
        title="Supprimer l'utilisateur"
        message={`Êtes-vous sûr de vouloir supprimer "${delTarget?.name}" ? Cette action est irréversible.`}
        onConfirm={handleDelete}
        onCancel={() => setDelTarget(null)}
        loading={delLoading}
      />

      {/* Detail modal */}
      <DetailModal
        open={detailOpen}
        title="Détails de l'utilisateur"
        onClose={() => { setDetailOpen(false); setDetailUser(null); }}
      >
        {detailLoading ? (
          <div style={{ textAlign: "center", padding: "32px 0" }}>
            <span className="a-spinner" style={{ display: "inline-block", width: 24, height: 24 }} />
          </div>
        ) : detailUser ? (
          <div>
            <div className="usr-detail-header">
              <div className="usr-detail-avatar">
                {detailUser.name?.[0]?.toUpperCase() ?? "?"}
              </div>
              <div>
                <p className="usr-detail-name">{detailUser.name}</p>
                <RoleChip role={detailUser.role} />
              </div>
            </div>
            <div className="a-detail-grid" style={{ marginTop: 16 }}>
              <div className="a-detail-item">
                <p className="a-detail-item__label">ID</p>
                <p className="a-detail-item__value">#{detailUser.id}</p>
              </div>
              <div className="a-detail-item">
                <p className="a-detail-item__label">Inscrit le</p>
                <p className="a-detail-item__value">{formatDate(detailUser.created_at)}</p>
              </div>
              <div className="a-detail-item a-detail-item--full">
                <p className="a-detail-item__label">E-mail</p>
                <p className="a-detail-item__value">{detailUser.email}</p>
              </div>
              <div className="a-detail-item">
                <p className="a-detail-item__label">Téléphone</p>
                <p className="a-detail-item__value">{detailUser.phone || "—"}</p>
              </div>
              <div className="a-detail-item">
                <p className="a-detail-item__label">Rôle</p>
                <p className="a-detail-item__value">{detailUser.role}</p>
              </div>
            </div>
          </div>
        ) : null}
      </DetailModal>

      <AdminToast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
