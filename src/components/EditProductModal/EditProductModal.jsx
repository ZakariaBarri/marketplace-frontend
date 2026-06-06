import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { CheckIcon, CloseIcon, TrashIcon } from "../icons/Icons";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useMetaData }    from "../../hooks/useMetaData";
import ProductFormFields  from "./components/ProductFormFields";
import ImagePanel         from "./components/ImagePanel";
import "./EditProductModal.css";

/* ── helpers ─────────────────────────────────────────────────────────────── */
function revokeAll(imgs) {
  imgs.forEach((img) => img.preview && URL.revokeObjectURL(img.preview));
}
function normaliseImages(raw = []) {
  return raw.map((img, i) =>
    typeof img === "string"
      ? { id: `str-${i}`, url: img, is_main: i === 0 }
      : { id: img.id ?? `img-${i}`, url: img.url ?? img, is_main: !!img.is_main }
  );
}

/* ── DeleteConfirmBanner ─────────────────────────────────────────────────── */
function DeleteConfirmBanner({ productTitle, onConfirm, onCancel, loading }) {
  return (
    <div className="em-delete-banner" role="alertdialog">
      <p className="em-delete-banner__title">Supprimer cette annonce ?</p>
      <p className="em-delete-banner__sub">
        "{productTitle}" sera définitivement supprimé. Cette action est irréversible.
      </p>
      <div className="em-delete-banner__row">
        <button className="em-delete-banner__confirm" onClick={onConfirm} disabled={loading} type="button">
          {loading ? <span className="em-btn-inner"><span className="em-spinner" /> Suppression…</span> : "Oui, supprimer"}
        </button>
        <button className="em-delete-banner__cancel" onClick={onCancel} disabled={loading} type="button">
          Conserver l'annonce
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   EditProductModal
   Image state spec:
     existingImages[]  — from server   { id, url, is_main }
     newImages[]       — this session  { id, file, preview }
     deleteImageIds[]  — queued removal
     mainImageId       — override for cover image (null = keep server value)
═══════════════════════════════════════════════════════════════════════════ */
export default function EditProductModal({ open, onClose, product }) {
  const firstFieldRef = useRef(null);
  const { editListing, deleteListing } = useMarketplace();

  const { categories, conditions, sizes, isLoading: metaLoading, errors: metaErrors, loadMetaData } = useMetaData();

  /* ── Form state ── */
  const [form, setForm] = useState({
    title: "", price: "", description: "",
    condition_id: "", category_id: "", size_id: "",
  });

  /* ── Image state ── */
  const [existingImages,  setExistingImages]  = useState([]);
  const [newImages,       setNewImages]       = useState([]);
  const [deleteImageIds,  setDeleteImageIds]  = useState([]);
  const [mainImageId,     setMainImageId]     = useState(null);

  /* ── UI state ── */
  const [errors,            setErrors]            = useState({});
  const [apiError,          setApiError]          = useState("");
  const [submitting,        setSubmitting]        = useState(false);
  const [success,           setSuccess]           = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting,          setDeleting]          = useState(false);

  /* ── Seed from product on open ── */
  useEffect(() => {
    if (open && product) {
      setForm({
        title:        product.title        ?? "",
        price:        String(product.price ?? ""),
        description:  product.description  ?? "",
        condition_id: String(product.condition_id ?? ""),
        category_id:  String(product.category_id  ?? ""),
        size_id:      String(product.size_id       ?? ""),
      });
      setExistingImages(normaliseImages(product.images ?? []));
      setNewImages([]);
      setDeleteImageIds([]);
      setMainImageId(null);
      setErrors({});
      setApiError("");
      setSuccess(false);
      setShowDeleteConfirm(false);
      loadMetaData();
    }
    if (!open) setNewImages((prev) => { revokeAll(prev); return []; });
  }, [open, product, loadMetaData]);

  /* ── Body scroll lock ── */
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  /* ── ESC to close ── */
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (e.key === "Escape" && !submitting && !deleting) onClose(); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open, onClose, submitting, deleting]);

  /* ── Focus on open ── */
  useEffect(() => {
    if (open) setTimeout(() => firstFieldRef.current?.focus(), 80);
  }, [open]);

  /* ── Derived ── */
  const keptExisting = existingImages.filter((img) => !deleteImageIds.includes(img.id));
  const totalImages  = keptExisting.length + newImages.length;

  const effectiveMainId =
    mainImageId
    ?? existingImages.find((img) => img.is_main && !deleteImageIds.includes(img.id))?.id
    ?? keptExisting[0]?.id
    ?? null;

  /* ── Handlers ── */
  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: "" }));
    if (apiError) setApiError("");
  }

  const handleSetMain = useCallback((id) => {
    setMainImageId(id);
    setDeleteImageIds((prev) => prev.filter((d) => d !== id));
    setErrors((er) => ({ ...er, images: "" }));
  }, []);

  const handleDeleteExisting = useCallback((id) => {
    setDeleteImageIds((prev) => prev.includes(id) ? prev : [...prev, id]);
    setMainImageId((prev) => (prev === id ? null : prev));
    setErrors((er) => ({ ...er, images: "" }));
  }, []);

  const handleRestore = useCallback((id) => {
    setDeleteImageIds((prev) => prev.filter((d) => d !== id));
  }, []);

  const handleAddNew = useCallback((toAdd) => {
    setNewImages((prev) => [...prev, ...toAdd]);
  }, []);

  const handleRemoveNew = useCallback((id) => {
    setNewImages((prev) => {
      const t = prev.find((img) => img.id === id);
      if (t?.preview) URL.revokeObjectURL(t.preview);
      return prev.filter((img) => img.id !== id);
    });
    setErrors((er) => ({ ...er, images: "" }));
  }, []);

  /* ── Diff payload ── */
  function buildPayload() {
    const p = {};
    const t = form.title.trim();
    if (t !== (product.title ?? "").trim())                                                p.title        = t;
    if (Number(form.price) !== Number(product.price ?? 0))                                 p.price        = Number(form.price);
    if (form.description.trim() !== (product.description ?? "").trim())                    p.description  = form.description.trim();
    if (form.condition_id && String(form.condition_id) !== String(product.condition_id ?? "")) p.condition_id = Number(form.condition_id);
    if (form.category_id  && String(form.category_id)  !== String(product.category_id  ?? "")) p.category_id  = Number(form.category_id);
    if (form.size_id      && String(form.size_id)       !== String(product.size_id      ?? "")) p.size_id      = Number(form.size_id);
    if (newImages.length)       p.imageFiles       = newImages.map((img) => img.file);
    if (mainImageId !== null)   p.main_image_id    = mainImageId;
    if (deleteImageIds.length)  p.delete_image_ids = deleteImageIds;
    return p;
  }

  function validate() {
    const e = {};
    const title = form.title.trim();
    if (!title)                  e.title = "Le titre est requis.";
    else if (title.length > 255) e.title = "Le titre doit contenir moins de 255 caractères.";
    const price = Number(form.price);
    if (form.price === "" || isNaN(price) || price < 0) e.price = "Entrez un prix valide (0 ou plus).";
    if (totalImages === 0) e.images = "Au moins une photo doit être conservée.";
    return e;
  }

  /* ── Submit ── */
  async function handleSubmit() {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    if (submitting) return;

    const payload = buildPayload();
    if (!Object.keys(payload).length) { onClose(); return; }

    setSubmitting(true);
    setApiError("");
    setErrors({});

    const { success: ok, error, fieldErrors } = await editListing(product.id, payload);
    setSubmitting(false);

    if (fieldErrors && typeof fieldErrors === "object") {
      const mapped = {};
      for (const [f, msgs] of Object.entries(fieldErrors)) {
        mapped[f] = Array.isArray(msgs) ? msgs[0] : String(msgs);
      }
      setErrors(mapped);
      setApiError(
        Object.keys(mapped).length === 1
          ? "Veuillez corriger le champ en surbrillance et réessayer."
          : `Veuillez corriger les ${Object.keys(mapped).length} champs en surbrillance et réessayer.`
      );
      return;
    }
    if (!ok) { setApiError(error || "Échec de la mise à jour. Veuillez réessayer."); return; }

    setSuccess(true);
    setTimeout(() => { setSuccess(false); onClose(); }, 1300);
  }

  /* ── Delete ── */
  async function handleDelete() {
    setDeleting(true);
    const { success: ok, error } = await deleteListing(product.id);
    setDeleting(false);
    if (!ok) { setApiError(error || "Échec de la suppression de l'annonce."); setShowDeleteConfirm(false); return; }
    onClose();
  }

  if (!product) return null;

  return createPortal(
    <div
      className={`em-backdrop${open ? " is-open" : ""}`}
      onClick={() => !submitting && !deleting && onClose()}
      role="dialog" aria-modal="true" aria-label="Modifier l'annonce"
    >
      <div className="em-panel" onClick={(e) => e.stopPropagation()}>

        {/* Header */}
        <div className="em-header">
          <div>
            <h2 className="em-header__title">Modifier l'annonce</h2>
            <p className="em-header__sub">Seuls les champs modifiés sont envoyés.</p>
          </div>
          <button className="em-header__close" onClick={onClose} disabled={submitting || deleting} aria-label="Fermer" type="button">
            <CloseIcon />
          </button>
        </div>

        {showDeleteConfirm && (
          <DeleteConfirmBanner
            productTitle={product.title}
            onConfirm={handleDelete}
            onCancel={() => setShowDeleteConfirm(false)}
            loading={deleting}
          />
        )}

        {success ? (
          <div className="em-success">
            <p className="em-success__emoji">✓</p>
            <p className="em-success__title">Annonce mise à jour !</p>
            <p className="em-success__sub">Vos modifications ont été enregistrées.</p>
          </div>
        ) : (
          <>
            {apiError && <div className="em-api-error" role="alert">{apiError}</div>}

            <ProductFormFields
              form={form}
              errors={errors}
              onChange={handleChange}
              submitting={submitting}
              categories={categories}
              conditions={conditions}
              sizes={sizes}
              metaLoading={metaLoading}
              metaErrors={metaErrors}
              firstFieldRef={firstFieldRef}
            />

            <ImagePanel
              existingImages={existingImages}
              newImages={newImages}
              deleteImageIds={deleteImageIds}
              effectiveMainId={effectiveMainId}
              submitting={submitting}
              errors={errors}
              onSetMain={handleSetMain}
              onDeleteExisting={handleDeleteExisting}
              onRestore={handleRestore}
              onAddNew={handleAddNew}
              onRemoveNew={handleRemoveNew}
              onErrorChange={(msg) => setErrors((er) => ({ ...er, images: msg }))}
            />

            <button
              className={`em-submit${submitting ? " em-submit--busy" : ""}`}
              type="button" onClick={handleSubmit}
              disabled={submitting || deleting || metaLoading}
              aria-busy={submitting}
            >
              <span className="em-btn-inner">
                {submitting
                  ? <><span className="em-spinner" /> Enregistrement…</>
                  : <><CheckIcon /> Enregistrer les modifications</>
                }
              </span>
            </button>

            <div className="em-footer">
              <button className="em-footer__cancel" type="button" onClick={onClose} disabled={submitting || deleting}>
                Annuler
              </button>
              <button
                className="em-footer__delete" type="button"
                onClick={() => setShowDeleteConfirm(true)}
                disabled={submitting || deleting || showDeleteConfirm}
              >
                <TrashIcon /> Supprimer l’annonce
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
