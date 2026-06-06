import { useRef, useCallback } from "react";
import { ExistingTile, NewTile, AddSlot } from "./ImageTiles";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGES = 5;

export default function ImagePanel({
  existingImages,
  newImages,
  deleteImageIds,
  effectiveMainId,
  submitting,
  errors,
  onSetMain,
  onDeleteExisting,
  onRestore,
  onAddNew,
  onRemoveNew,
  onErrorChange,
}) {
  const fileInputRef = useRef(null);

  const keptExisting = existingImages.filter((img) => !deleteImageIds.includes(img.id));
  const totalImages  = keptExisting.length + newImages.length;
  const remaining    = MAX_IMAGES - totalImages;
  const canAdd       = remaining > 0;

  const handleImageSelect = useCallback((e) => {
    const incoming = Array.from(e.target.files || []);
    const valid    = incoming.filter((f) => ACCEPTED_TYPES.includes(f.type));
    const invalid  = incoming.length - valid.length;

    const slots   = MAX_IMAGES - totalImages;
    if (slots <= 0) {
      onErrorChange(`Maximum ${MAX_IMAGES} photos reached.`);
      return;
    }

    const toAdd = valid.slice(0, slots).map((f) => ({
      id:      `new-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file:    f,
      preview: URL.createObjectURL(f),
    }));

    const msgs = [
      invalid > 0       ? `${invalid} unsupported file(s) skipped.`              : "",
      valid.length > slots ? `Only ${slots} photo(s) added (cap of ${MAX_IMAGES}).` : "",
    ].filter(Boolean).join(" ");

    onErrorChange(msgs);
    onAddNew(toAdd);
    e.target.value = "";
  }, [totalImages, onAddNew, onErrorChange]);

  return (
    <div className={`em-images-panel${errors.images ? " has-error" : ""}`}>

      <div className="em-images-panel__header">
        <span className="em-images-panel__title">Photos</span>
        <span className={[
          "em-images-panel__cap",
          totalImages >= MAX_IMAGES ? "em-images-panel__cap--full" : "",
          totalImages > 0 && totalImages < MAX_IMAGES ? "em-images-panel__cap--ok" : "",
        ].join(" ").trim()}>
          {totalImages} / {MAX_IMAGES}
        </span>
      </div>

      {/* ─── Section A: Existing ─── */}
      {existingImages.length > 0 && (
        <div className="em-img-section">
          <div className="em-img-section__header">
            <span className="em-img-section__label">A · Photos existantes</span>
            {deleteImageIds.length > 0 && (
              <span className="em-img-section__note">
                {deleteImageIds.length} sera supprimé lors de l’enregistrement
              </span>
            )}
          </div>
          <div className="em-tile-grid">
            {existingImages.map((img) => (
              <ExistingTile
                key={img.id}
                img={img}
                isMain={img.id === effectiveMainId}
                isDeleted={deleteImageIds.includes(img.id)}
                onSetMain={onSetMain}
                onDelete={onDeleteExisting}
                onRestore={onRestore}
                disabled={submitting}
              />
            ))}
          </div>
        </div>
      )}

      {/* ─── Section B: New uploads ─── */}
      <div className="em-img-section">
        <div className="em-img-section__header">
          <span className="em-img-section__label">B · Nouvelles photos</span>
          {newImages.length > 0 && (
            <span className="em-img-section__note em-img-section__note--new">
              {newImages.length} en attente
            </span>
          )}
        </div>
        <div className="em-tile-grid">
          {newImages.map((img, i) => (
            <NewTile key={img.id} img={img} index={i} onRemove={onRemoveNew} disabled={submitting} />
          ))}
          {canAdd && (
            <AddSlot onClick={() => fileInputRef.current?.click()} disabled={submitting} remaining={remaining} />
          )}
        </div>
        {!canAdd && (
          <p className="em-cap-note">Maximum {MAX_IMAGES} photos atteint — supprimez-en une pour en ajouter une autre.</p>
        )}
      </div>

      {errors.images && <p className="em-error em-error--images">{errors.images}</p>}

      <input
        ref={fileInputRef}
        type="file" multiple
        accept="image/jpeg,image/png,image/webp"
        onChange={handleImageSelect}
        style={{ display: "none" }}
        aria-hidden="true" tabIndex={-1}
      />
    </div>
  );
}
