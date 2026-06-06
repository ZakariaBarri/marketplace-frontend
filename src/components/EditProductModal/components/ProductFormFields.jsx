/* ── ProductFormFields ────────────────────────────────────────────────────────
   Pure presentational form: title, description, price, category, condition, size.
   All state lives in parent (EditProductModal) — only callbacks passed down.
───────────────────────────────────────────────────────────────────────────── */
export default function ProductFormFields({ form, errors, onChange, submitting, categories, conditions, sizes, metaLoading, metaErrors }) {
  return (
    <div className="em-fields">

      {/* Title */}
      <div className="em-field-group">
        <input
          className={`em-field${errors.title ? " has-error" : ""}`}
          type="text" name="title" value={form.title}
          onChange={onChange} placeholder="Titre"
          aria-label="Titre" maxLength={255} disabled={submitting}
        />
        <div className="em-field-meta">
          {errors.title ? <p className="em-error">{errors.title}</p> : <span />}
          <span className={`em-char-count${form.title.length > 240 ? " em-char-count--warn" : ""}`}>
            {form.title.length}/255
          </span>
        </div>
      </div>

      {/* Description */}
      <div className="em-field-group">
        <textarea
          className={`em-field em-textarea${errors.description ? " has-error" : ""}`}
          name="description" value={form.description}
          onChange={onChange} placeholder="Description"
          rows={3} aria-label="Description" disabled={submitting}
        />
        {errors.description && <p className="em-error">{errors.description}</p>}
      </div>

      {/* Price */}
      <div className="em-field-group">
        <div className="em-price-wrap">
          <span className="em-price-symbol">$</span>
          <input
            className={`em-field em-price-input${errors.price ? " has-error" : ""}`}
            type="number" name="price" value={form.price}
            onChange={onChange} placeholder="0.00"
            min="0" step="0.01" aria-label="Prix (MAD)" disabled={submitting}
          />
        </div>
        {errors.price && <p className="em-error">{errors.price}</p>}
      </div>

      {/* Category + Condition */}
      <div className="em-field-row">
        <SelectField
          name="category_id" value={form.category_id} onChange={onChange}
          label="Catégorie" error={errors.category_id}
          options={categories} loading={metaLoading} loadError={metaErrors?.categories}
          disabled={submitting || metaLoading}
        />
        <SelectField
          name="condition_id" value={form.condition_id} onChange={onChange}
          label="État" error={errors.condition_id}
          options={conditions} loading={metaLoading} loadError={metaErrors?.conditions}
          disabled={submitting || metaLoading}
        />
      </div>

      {/* Size */}
      <SelectField
        name="size_id" value={form.size_id} onChange={onChange}
        label="Taille" error={errors.size_id}
        options={sizes} loading={metaLoading} loadError={metaErrors?.sizes}
        disabled={submitting || metaLoading}
      />
    </div>
  );
}

/* ── Reusable select ── */
function SelectField({ name, value, onChange, label, error, options, loading, loadError, disabled }) {
  return (
    <div className="em-field-group">
      <select
        className={`em-field em-select${error ? " has-error" : ""}`}
        name={name} value={value} onChange={onChange}
        aria-label={label} disabled={disabled}
      >
        {loading    ? <option value="">Chargement…</option>
          : loadError ? <option value="">Échec du chargement</option>
          : <>
              <option value="">{label}…</option>
              {options.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </>
        }
      </select>
      {error && <p className="em-error">{error}</p>}
    </div>
  );
}
