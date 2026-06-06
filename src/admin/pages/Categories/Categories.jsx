import { useEffect, useState, useCallback } from "react";
import {
  getCategories,
  deleteCategory,
  createCategory,
  updateCategory,
} from "../../api/adminApi";
import {
  DataTable,
  Pagination,
  ConfirmModal,
  AdminToast,
  useToast,
  Badge,
  PageHeader,
  FormModal,
} from "../../components/AdminUI";
import "../../components/AdminUI.css";
import "./Categories.css";

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [meta,       setMeta]       = useState({ current_page: 1, last_page: 1 });
  const [loading,    setLoading]    = useState(true);
  const [page,       setPage]       = useState(1);

  // Delete
  const [delTarget,  setDelTarget]  = useState(null);
  const [delLoading, setDelLoading] = useState(false);

  // Create / Edit form
  const [formOpen,   setFormOpen]   = useState(false);
  const [editTarget, setEditTarget] = useState(null); // null = create
  const [formName,   setFormName]   = useState("");
  const [formErrors, setFormErrors] = useState({});
  const [formLoading, setFormLoading] = useState(false);

  const { toasts, addToast, dismissToast } = useToast();

  const load = useCallback(async (pg = 1) => {
    setLoading(true);
    const { data, error } = await getCategories(pg);
    if (error) {
      addToast(error, "error");
    } else {
      const list = data?.data ?? data ?? [];
      setCategories(Array.isArray(list) ? list : []);
      setMeta({
        current_page: data?.current_page ?? pg,
        last_page:    data?.last_page    ?? 1,
      });
    }
    setLoading(false);
  }, [addToast]);

  useEffect(() => { load(page); }, [page, load]);

  function openCreate() {
    setEditTarget(null);
    setFormName("");
    setFormErrors({});
    setFormOpen(true);
  }

  function openEdit(category) {
    setEditTarget(category);
    setFormName(category.name);
    setFormErrors({});
    setFormOpen(true);
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    const name = formName.trim();
    if (!name) {
      setFormErrors({ name: "Le nom est requis." });
      return;
    }
    if (name.length > 25) {
      setFormErrors({ name: "Le nom doit contenir au plus 25 caractères." });
      return;
    }

    setFormLoading(true);
    let result;
    if (editTarget) {
      result = await updateCategory(editTarget.id, { name });
    } else {
      result = await createCategory({ name });
    }
    setFormLoading(false);

    if (result.error) {
      // fieldErrors from server
      if (result.fieldErrors?.name) {
        setFormErrors({ name: result.fieldErrors.name[0] });
      } else {
        addToast(result.error, "error");
      }
    } else {
      addToast(
        editTarget ? `Catégorie « ${name} » mise à jour.` : `Catégorie « ${name} » créée.`,
        "success"
      );
      setFormOpen(false);
      load(page);
    }
  }

  async function handleDelete() {
    if (!delTarget) return;
    setDelLoading(true);
    const { error } = await deleteCategory(delTarget.id);
    setDelLoading(false);
    if (error) {
      addToast(error, "error");
    } else {
      addToast(`Catégorie « ${delTarget.name} » supprimée.`, "success");
      setDelTarget(null);
      load(page);
    }
  }

  const COLUMNS = [
    { key: "id", label: "ID", width: 60, render: (r) => <span className="a-id">#{r.id}</span> },
    {
      key: "name",
      label: "Nom",
      render: (r) => <span className="cat-name">{r.name}</span>,
    },
    {
      key: "products_count",
      label: "Produits",
      render: (r) => (
        <Badge variant={r.products_count > 0 ? "info" : "default"}>
          {r.products_count ?? 0}
        </Badge>
      ),
    },
    { key: "created_at", label: "Créée le", render: (r) => formatDate(r.created_at) },
    {
      key: "actions",
      label: "",
      width: 100,
      render: (r) => (
        <div className="a-actions">
          <button
            className="a-action-btn a-action-btn--edit"
            title="Modifier"
            onClick={() => openEdit(r)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </button>
          <button
            className="a-action-btn a-action-btn--delete"
            title={r.products_count > 0 ? "Impossible : contient des produits" : "Supprimer"}
            onClick={() => {
              if (r.products_count > 0) {
                addToast("Impossible de supprimer une catégorie qui contient des produits.", "error");
                return;
              }
              setDelTarget(r);
            }}
          >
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
        title="Catégories"
        subtitle="Gérer les catégories de produits"
        action={
          <button className="a-btn a-btn--primary" onClick={openCreate}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ width: 14, height: 14 }}>
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Nouvelle catégorie
          </button>
        }
      />

      <div className="a-card">
        <DataTable columns={COLUMNS} rows={categories} loading={loading} emptyText="Aucune catégorie pour l'instant." />
        <Pagination current={meta.current_page} total={meta.last_page} onChange={setPage} />
      </div>

      {/* Create / Edit modal */}
      <FormModal
        open={formOpen}
        title={editTarget ? "Modifier la catégorie" : "Nouvelle catégorie"}
        onClose={() => setFormOpen(false)}
      >
        <form onSubmit={handleFormSubmit} noValidate>
          <div className="a-field">
            <label htmlFor="cat-name">Nom de la catégorie</label>
            <input
              id="cat-name"
              type="text"
              placeholder="ex. T-Shirts"
              value={formName}
              onChange={(e) => {
                setFormName(e.target.value);
                setFormErrors({});
              }}
              className={formErrors.name ? "error" : ""}
              maxLength={25}
              autoFocus
            />
            {formErrors.name && (
              <p className="a-field__error">{formErrors.name}</p>
            )}
            <p style={{ fontSize: 11, color: "#3a3a3a", marginTop: 2 }}>
              {formName.length} / 25 characters
            </p>
          </div>
          <div className="a-form-actions">
            <button
              type="button"
              className="a-btn a-btn--ghost"
              onClick={() => setFormOpen(false)}
              disabled={formLoading}
            >
              Cancel
            </button>
            <button type="submit" className="a-btn a-btn--primary" disabled={formLoading}>
              {formLoading
                ? "Enregistrement…"
                : editTarget
                ? "Enregistrer"
                : "Créer"}
            </button>
          </div>
        </form>
      </FormModal>

      {/* Delete confirm */}
      <ConfirmModal
        open={!!delTarget}
        title="Supprimer la catégorie"
        message={`Supprimer "${delTarget?.name}" ? Cette action est irréversible.`}
        onConfirm={handleDelete}
        onCancel={() => setDelTarget(null)}
        loading={delLoading}
      />

      <AdminToast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
