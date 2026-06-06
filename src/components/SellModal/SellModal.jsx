import { useEffect, useRef, useState, useCallback } from "react";
import { CameraIcon } from "../icons/Icons";
import { useMarketplace } from "../../context/MarketplaceContext";
import { useMetaData } from "../../hooks/useMetaData";
import "./SellModal.css";

/* ─────────────────────────────────────────────────────────────────────────────
   SellModal (v4 — Product Creation Form with Dynamic Metadata)
   Extended with:
     • ID-based CONDITIONS & CATEGORIES (condition_id / category_id)
     • Multi-image upload (2–5 images, jpg/png/webp)
     • Image preview grid with remove-per-image
     • Full frontend validation with inline errors
     • Body scroll lock while open
     • ESC to close, focus first field on open
     • Dynamic metadata fetching (categories, conditions, sizes from API)
     • Loading states for selects while fetching
     • Graceful error handling for metadata failures
───────────────────────────────────────────────────────────────────────────── */

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MIN_IMAGES = 2;
const MAX_IMAGES = 5;

const EMPTY_FORM = {
  title: "",
  price: "",
  category_id: "",
  size_id: "",
  condition_id: "",
  description: "",
};

function revokeAll(imgs) {
  imgs.forEach((img) => URL.revokeObjectURL(img.preview));
}

function SellModal({ open, onClose }) {
  const firstFieldRef = useRef(null);
  const fileInputRef  = useRef(null);
  const { addListing } = useMarketplace();

  // Metadata fetching hook
  const {
    categories,
    conditions,
    sizes,
    isLoading: metaLoading,
    hasData: metaLoaded,
    errors: metaErrors,
    loadMetaData,
  } = useMetaData();

  const [form,       setForm]       = useState(EMPTY_FORM);
  const [errors,     setErrors]     = useState({});
  const [images,     setImages]     = useState([]);
  const [success,    setSuccess]    = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError,   setApiError]   = useState("");

  /* ── Load metadata when modal opens ── */
  useEffect(() => {
    if (open) {
      loadMetaData();
    }
  }, [open, loadMetaData]);

  /* ── Focus first field & reset on open/close ── */
  useEffect(() => {
    if (open) {
      if (firstFieldRef.current) firstFieldRef.current.focus();
    } else {
      setForm(EMPTY_FORM);
      setErrors({});
      setSuccess(false);
      setApiError("");
      setImages((prev) => { revokeAll(prev); return []; });
    }
  }, [open]);

  /* ── ESC to close ── */
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape" && !submitting) onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, submitting]);

  /* ── Field change ── */
  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: "" }));
    if (apiError) setApiError("");
  }

  /* ── Image selection ── */
  const handleImageSelect = useCallback((e) => {
    const incoming = Array.from(e.target.files || []);
    const valid   = incoming.filter((f) => ACCEPTED_TYPES.includes(f.type));
    const skipped = incoming.length - valid.length;

    if (valid.length === 0 && incoming.length > 0) {
      setErrors((er) => ({ ...er, images: "Seuls les fichiers JPG, PNG ou WEBP sont autorisés." }));
      e.target.value = "";
      return;
    }

    setImages((prev) => {
      const combined = [
        ...prev,
        ...valid.map((f) => ({
          id:      `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file:    f,
          preview: URL.createObjectURL(f),
        })),
      ];
      const trimmed = combined.slice(0, MAX_IMAGES);
      combined.slice(MAX_IMAGES).forEach((img) => URL.revokeObjectURL(img.preview));
      return trimmed;
    });

    setErrors((er) => ({
      ...er,
      images: skipped > 0
        ? `${skipped} fichier(s) ignoré(s) — seuls JPG, PNG ou WEBP autorisés.`
        : "",
    }));

    e.target.value = "";
  }, []);

  /* ── Remove single image ── */
  const handleRemoveImage = useCallback((id) => {
    setImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((img) => img.id !== id);
    });
    setErrors((er) => ({ ...er, images: "" }));
  }, []);

  /* ── Open file picker ── */
  const openFilePicker = useCallback(() => {
    if (fileInputRef.current) fileInputRef.current.click();
  }, []);

  /* ── Validation ── */
  function validate() {
    const e = {};
    const title = form.title.trim();

    if (!title)                  e.title        = "Le titre est requis.";
    else if (title.length > 255) e.title        = "Le titre doit contenir moins de 255 caractères.";

    if (!form.description.trim()) e.description = "La description est requise.";

    const price = Number(form.price);
    if (form.price === "" || isNaN(price) || price < 0)
                                  e.price       = "Entrez un prix valide (0 ou plus).";

    if (!form.condition_id)       e.condition_id = "Choisissez un état.";
    if (!form.category_id)        e.category_id  = "Choisissez une catégorie.";
    if (!form.size_id)            e.size_id      = "Choisissez une taille.";

    if (images.length < MIN_IMAGES)
      e.images = `Veuillez ajouter au moins ${MIN_IMAGES} photos.`;
    else if (images.length > MAX_IMAGES)
      e.images = `Maximum ${MAX_IMAGES} photos autorisées.`;

    return e;
  }

  /* ── Submit ── */
  async function handleSubmit() {
    // 1. Front-end validation first — avoids a needless round-trip
    const e = validate();
    if (Object.keys(e).length > 0) { setErrors(e); return; }

    // 2. Guard double-submit
    if (submitting) return;
    setSubmitting(true);
    setApiError("");
    setErrors({});

    // 3. Call API — POST /api/products with multipart/form-data
    const { data, error, fieldErrors } = await addListing({
      title:        form.title.trim(),
      description:  form.description.trim(),
      price:        Number(form.price),
      condition_id: Number(form.condition_id),
      category_id:  Number(form.category_id),
      size_id:      Number(form.size_id),
      imageFiles:   images.map((img) => img.file),
    });

    setSubmitting(false);

    // 4a. Laravel 422 — map per-field messages back to input errors
    if (fieldErrors && typeof fieldErrors === "object") {
      const mapped = {};
      for (const [field, messages] of Object.entries(fieldErrors)) {
        // messages is always an array in Laravel validation output
        mapped[field] = Array.isArray(messages) ? messages[0] : String(messages);
      }
      setErrors(mapped);

      // Surface a short banner too so the user knows what happened
      const fieldCount = Object.keys(mapped).length;
      setApiError(
        fieldCount === 1
          ? "Veuillez corriger le champ en surbrillance et réessayer."
          : `Veuillez corriger les ${fieldCount} champs en surbrillance et réessayer.`
      );
      return;
    }

    // 4b. Generic server / network error
    if (!data) {
      setApiError(error || "Échec de la publication. Veuillez réessayer.");
      return;
    }

    // 5. Success — flash confirmation, then close & reset
    setSuccess(true);
    setTimeout(() => { setSuccess(false); onClose(); }, 1400);
  }

  const canAddMore = images.length < MAX_IMAGES;

  return (
    <div
      className={`modal-backdrop ${open ? "is-open" : ""}`}
      onClick={() => !submitting && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Mettre un article en vente"
    >
      <div className="modal" onClick={(e) => e.stopPropagation()}>

        {/* ── Header ── */}
        <div className="modal__header">
          <div className="modal__icon" aria-hidden="true"><CameraIcon /></div>
          <h2 className="modal__title">Mettre en vente</h2>
          <p className="modal__sub">Transformez votre garde-robe en trouvaille pour quelqu'un d'autre.</p>
        </div>

        {success ? (
          <div className="modal__success">
            <p className="modal__success-emoji">🎉</p>
            <p className="modal__success-title">Publié !</p>
            <p className="modal__success-sub">Votre article est maintenant en ligne sur Thrift.</p>
          </div>
        ) : (
          <>
            {apiError && (
              <div className="modal__api-error" role="alert">{apiError}</div>
            )}

            <div className="modal__fields">

              {/* ── Title ── */}
              <div className="modal__field-group">
                <input
                  ref={firstFieldRef}
                  className={`modal__field ${errors.title ? "has-error" : ""}`}
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="Titre — ex. Vintage Levi's 501"
                  aria-label="Titre de l'article"
                  maxLength={255}
                  disabled={submitting}
                />
                <div className="modal__field-meta">
                  {errors.title
                    ? <p className="modal__error">{errors.title}</p>
                    : <span />
                  }
                  <span className={`modal__char-count ${form.title.length > 240 ? "modal__char-count--warn" : ""}`}>
                    {form.title.length}/255
                  </span>
                </div>
              </div>

              {/* ── Description ── */}
              <div className="modal__field-group">
                <textarea
                  className={`modal__field modal__textarea ${errors.description ? "has-error" : ""}`}
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Description — mesures, notes de marque, défauts… (requis)"
                  rows={3}
                  aria-label="Description"
                  disabled={submitting}
                />
                {errors.description && <p className="modal__error">{errors.description}</p>}
              </div>

              {/* ── Price ── */}
              <div className="modal__field-group">
                <div className="modal__price-wrap">
                  <span className="modal__price-symbol">$</span>
                  <input
                    className={`modal__field modal__price-input ${errors.price ? "has-error" : ""}`}
                    type="number"
                    name="price"
                    value={form.price}
                    onChange={handleChange}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    aria-label="Prix"
                    disabled={submitting}
                  />
                </div>
                {errors.price && <p className="modal__error">{errors.price}</p>}
              </div>

              {/* ── Category + Condition ── */}
              <div className="modal__field-row">
                <div className="modal__field-group">
                  <select
                    className={`modal__field modal__select ${errors.category_id ? "has-error" : ""}`}
                    name="category_id"
                    value={form.category_id}
                    onChange={handleChange}
                    aria-label="Catégorie"
                    disabled={submitting || metaLoading}
                  >
                    {metaLoading ? (
                      <option value="">Chargement...</option>
                    ) : metaErrors.categories ? (
                      <option value="">Échec du chargement des catégories</option>
                    ) : (
                      <>
                        <option value="">Catégorie…</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </>
                    )}
                  </select>
                  {errors.category_id && <p className="modal__error">{errors.category_id}</p>}
                  {metaErrors.categories && !errors.category_id && (
                    <p className="modal__error">{metaErrors.categories}</p>
                  )}
                </div>

                <div className="modal__field-group">
                  <select
                    className={`modal__field modal__select ${errors.condition_id ? "has-error" : ""}`}
                    name="condition_id"
                    value={form.condition_id}
                    onChange={handleChange}
                    aria-label="État"
                    disabled={submitting || metaLoading}
                  >
                    {metaLoading ? (
                      <option value="">Chargement...</option>
                    ) : metaErrors.conditions ? (
                      <option value="">Échec du chargement des états</option>
                    ) : (
                      <>
                        <option value="">État…</option>
                        {conditions.map((c) => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </>
                    )}
                  </select>
                  {errors.condition_id && <p className="modal__error">{errors.condition_id}</p>}
                  {metaErrors.conditions && !errors.condition_id && (
                    <p className="modal__error">{metaErrors.conditions}</p>
                  )}
                </div>
              </div>

              {/* ── Size ── */}
              <div className="modal__field-group">
                <select
                  className={`modal__field modal__select ${errors.size_id ? "has-error" : ""}`}
                  name="size_id"
                  value={form.size_id}
                  onChange={handleChange}
                  aria-label="Taille"
                  disabled={submitting || metaLoading || sizes.length === 0}
                >
                  {metaLoading ? (
                    <option value="">Chargement...</option>
                  ) : metaErrors.sizes ? (
                    <option value="">Échec du chargement des tailles</option>
                  ) : (
                    <>
                      <option value="">Taille…</option>
                      {sizes.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </>
                  )}
                </select>
                {errors.size_id && <p className="modal__error">{errors.size_id}</p>}
                {metaErrors.sizes && !errors.size_id && (
                  <p className="modal__error">{metaErrors.sizes}</p>
                )}
              </div>

              {/* ── Multi-image upload ── */}
              <div className="modal__field-group">
                <div className={`modal__images-section${errors.images ? " has-image-error" : ""}`}>

                  <div className="modal__images-label-row">
                    <span className="modal__images-label">
                      Photos <span className="modal__images-required">*</span>
                    </span>
                    <span className={`modal__images-count${images.length >= MIN_IMAGES ? " modal__images-count--ok" : ""}`}>
                      {images.length} / {MAX_IMAGES}
                    </span>
                  </div>

                  <div className="modal__photo-grid">
                    {images.map((img, idx) => (
                      <div key={img.id} className="modal__photo-thumb">
                        <img
                          src={img.preview}
                          alt={`Preview ${idx + 1}`}
                          className="modal__photo-img"
                        />
                        {idx === 0 && (
                          <span className="modal__photo-badge">Couverture</span>
                        )}
                        <button
                          type="button"
                          className="modal__photo-remove"
                          onClick={() => handleRemoveImage(img.id)}
                          aria-label={`Supprimer la photo ${idx + 1}`}
                          disabled={submitting}
                        >
                          ×
                        </button>
                      </div>
                    ))}

                    {canAddMore && (
                      <button
                        type="button"
                        className={`modal__photo-add${images.length === 0 ? " modal__photo-add--empty" : ""}`}
                        onClick={openFilePicker}
                        disabled={submitting}
                        aria-label="Ajouter des photos"
                      >
                        <span className="modal__photo-add-icon">
                          <CameraIcon />
                        </span>
                        {images.length === 0 ? (
                          <>
                            <span className="modal__photo-add-text">Ajouter des photos</span>
                            <span className="modal__photo-add-hint">
                              {MIN_IMAGES}–{MAX_IMAGES} · JPG, PNG, WEBP
                            </span>
                          </>
                        ) : (
                          <span className="modal__photo-add-text modal__photo-add-text--small">
                            Ajouter plus
                          </span>
                        )}
                      </button>
                    )}
                  </div>

                  {!canAddMore && (
                    <p className="modal__images-max-hint">
                      Maximum {MAX_IMAGES} photos reached.
                    </p>
                  )}
                </div>

                {errors.images && <p className="modal__error">{errors.images}</p>}

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageSelect}
                  style={{ display: "none" }}
                  aria-hidden="true"
                  tabIndex={-1}
                />
              </div>

            </div>

            <button
              className={`modal__submit${submitting ? " modal__submit--loading" : ""}`}
              type="button"
              onClick={handleSubmit}
              disabled={submitting || metaLoading}
              aria-busy={submitting}
            >
              {submitting ? (
                <span className="modal__submit-inner">
                  <span className="modal__spinner" aria-hidden="true" />
                  Publishing…
                </span>
              ) : metaLoading ? (
                "Chargement du formulaire…"
              ) : (
                "Publier l'annonce"
              )}
            </button>
            <button
              className="modal__cancel"
              type="button"
              onClick={onClose}
              disabled={submitting}
            >
              Annuler
            </button>
          </>
        )}

      </div>
    </div>
  );
}

export default SellModal;
