import { CameraIcon, TrashIcon } from "../../icons/Icons";

/* ── ExistingTile ─────────────────────────────────────────────────────────── */
export function ExistingTile({ img, isMain, isDeleted, onSetMain, onDelete, onRestore, disabled }) {
  return (
    <div
      className={[
        "em-tile", "em-tile--existing",
        isMain    ? "em-tile--main"    : "",
        isDeleted ? "em-tile--deleted" : "",
      ].join(" ").trim()}
    >
      <img src={img.url} alt="Produit" className="em-tile__img" loading="lazy" />

      {isMain && !isDeleted && (
        <span className="em-tile__badge em-tile__badge--main">★ Couverture</span>
      )}

      {isDeleted ? (
        <div className="em-tile__deleted-overlay">
          <span className="em-tile__deleted-text">Sera supprimée</span>
          <button className="em-tile__undo-btn" onClick={() => onRestore(img.id)} disabled={disabled} type="button">
            ↩ Annuler
          </button>
        </div>
      ) : (
        <div className="em-tile__controls">
          {!isMain && (
            <button
              className="em-tile__ctrl em-tile__ctrl--star"
              onClick={() => onSetMain(img.id)}
              disabled={disabled} type="button" title="Définir comme couverture"
            >
              ☆ couverture
            </button>
          )}
          <button
            className="em-tile__ctrl em-tile__ctrl--remove"
            onClick={() => onDelete(img.id)}
            disabled={disabled} type="button" title="Supprimer cette photo"
          >
            <TrashIcon /> Supprimer
          </button>
        </div>
      )}
    </div>
  );
}

/* ── NewTile ──────────────────────────────────────────────────────────────── */
export function NewTile({ img, index, onRemove, disabled }) {
  return (
    <div className="em-tile em-tile--new">
      <img src={img.preview} alt={`Nouvelle photo ${index + 1}`} className="em-tile__img" />
      <span className="em-tile__badge em-tile__badge--new">Nouveau</span>
      <div className="em-tile__controls">
        <button
          className="em-tile__ctrl em-tile__ctrl--remove"
          onClick={() => onRemove(img.id)}
          disabled={disabled} type="button" title="Supprimer"
        >
          <TrashIcon /> Supprimer
        </button>
      </div>
    </div>
  );
}

/* ── AddSlot ──────────────────────────────────────────────────────────────── */
export function AddSlot({ onClick, disabled, remaining }) {
  return (
    <button
      className="em-tile em-tile--add"
      onClick={onClick}
      disabled={disabled} type="button"
      aria-label={`Ajouter une photo (${remaining} emplacement${remaining !== 1 ? "s" : ""} restant${remaining !== 1 ? "s" : ""})`}
    >
      <span className="em-tile__add-icon"><CameraIcon /></span>
      <span className="em-tile__add-label">Ajouter une photo</span>
      <span className="em-tile__add-hint">{remaining} emplacement{remaining !== 1 ? "s" : ""} restant{remaining !== 1 ? "s" : ""}</span>
    </button>
  );
}
