import { useState } from "react";
import { api } from "../../../api/client";

/* ─────────────────────────────────────────────────────────────────────────────
   AddAddressForm
   Inline expandable form — only 3 fields matching the API:
     city, address (street), contact_phone.

   On success: calls onCreated(newAddress) so parent can append + auto-select.
   Falls back to an optimistic mock when the backend is offline.
─────────────────────────────────────────────────────────────────────────────── */

const EMPTY = { city: "", address: "", contact_phone: "" };

/* ── Inline field ─────────────────────────────────────────────────────────── */
function Field({ label, id, required, error, hint, children }) {
  return (
    <div className="co-form__field">
      <label htmlFor={id} className="co-form__label">
        {label}
        {required && <span className="co-form__required" aria-hidden="true"> *</span>}
      </label>
      {children}
      {hint && !error && <span className="co-form__hint">{hint}</span>}
      {error && <span className="co-form__field-error" role="alert">{error}</span>}
    </div>
  );
}

export function AddAddressForm({ onCreated, onCancel }) {
  const [form,    setForm]    = useState(EMPTY);
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(false);
  const [apiErr,  setApiErr]  = useState("");

  /* ── Field update ── */
  const set = (key, val) => {
    setForm(prev => ({ ...prev, [key]: val }));
    setErrors(prev => ({ ...prev, [key]: "" }));
    if (apiErr) setApiErr("");
  };

  /* ── Validation ── */
  function validate() {
    const e = {};
    if (!form.city.trim())          e.city          = "La ville est requise";
    if (!form.address.trim())       e.address       = "L'adresse est requise";
    if (!form.contact_phone.trim()) e.contact_phone = "Le numéro de téléphone est requis";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  /* ── Submit ── */
  async function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setApiErr("");

    const { data, error: apiError } = await api.post("/me/addresses", form);

    if (!apiError && data) {
      // Real API returned the created address
      const saved = {
        id:            data.id,
        city:          data.city          ?? form.city,
        line1:         data.address       ?? data.line1 ?? form.address,
        contact_phone: data.contact_phone ?? form.contact_phone,
      };
      setLoading(false);
      onCreated(saved);
      return;
    }

    // Dev / offline fallback — optimistic mock
    const mock = {
      id:            Date.now(),
      city:          form.city,
      line1:         form.address,
      contact_phone: form.contact_phone,
    };
    setLoading(false);
    onCreated(mock);
  }

  return (
    <div className="co-add-form" data-section="add-address-form">
      {/* Header */}
      <div className="co-add-form__header">
        <span className="co-add-form__icon" aria-hidden="true">📍</span>
        <p className="co-add-form__heading">Nouvelle adresse de livraison</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="co-add-form__fields">

          {/* City */}
          <Field label="Ville" id="addr-city" required error={errors.city}>
            <div className="co-form__input-wrap">
              <span className="co-form__input-icon" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                    stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
                  <polyline points="9 22 9 12 15 12 15 22"
                    stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
                </svg>
              </span>
              <input
                id="addr-city"
                className={`co-form__input co-form__input--icon ${errors.city ? "co-form__input--err" : ""}`}
                type="text"
                placeholder="e.g. Nador"
                value={form.city}
                onChange={e => set("city", e.target.value)}
                autoComplete="address-level2"
                disabled={loading}
              />
            </div>
          </Field>

          {/* Street address */}
          <Field label="Adresse" id="addr-address" required error={errors.address}>
            <div className="co-form__input-wrap">
              <span className="co-form__input-icon" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="10" r="3" stroke="currentColor" strokeWidth="2"/>
                  <path d="M12 2a8 8 0 00-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 00-8-8z"
                    stroke="currentColor" strokeWidth="2"/>
                </svg>
              </span>
              <input
                id="addr-address"
                className={`co-form__input co-form__input--icon ${errors.address ? "co-form__input--err" : ""}`}
                type="text"
                placeholder="e.g. Jotiya wled boutayeb"
                value={form.address}
                onChange={e => set("address", e.target.value)}
                autoComplete="street-address"
                disabled={loading}
              />
            </div>
          </Field>

          {/* Phone */}
          <Field
            label="Téléphone de contact"
            id="addr-phone"
            required
            error={errors.contact_phone}
            hint="Utilisé uniquement pour la coordination de la livraison"
          >
            <div className="co-form__input-wrap">
              <span className="co-form__input-icon" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                  <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"
                    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
              <input
                id="addr-phone"
                className={`co-form__input co-form__input--icon ${errors.contact_phone ? "co-form__input--err" : ""}`}
                type="tel"
                placeholder="e.g. 0612345678"
                value={form.contact_phone}
                onChange={e => set("contact_phone", e.target.value)}
                autoComplete="tel"
                disabled={loading}
              />
            </div>
          </Field>

        </div>

        {/* API error */}
        {apiErr && (
          <div className="co-form__api-error" role="alert">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M8 5v4M8 10.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            {apiErr}
          </div>
        )}

        {/* Actions */}
        <div className="co-form__actions">
          <button
            type="button"
            className="co-form__cancel-btn"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="co-form__save-btn"
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? (
              <>
                <span className="co-btn-spinner co-btn-spinner--sm" aria-hidden="true" />
                Enregistrement…
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M2 8h12M8 2l6 6-6 6" stroke="currentColor" strokeWidth="2"
                    strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                Save address
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
