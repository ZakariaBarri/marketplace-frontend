import { useState, useEffect } from "react";
import { useNavigate }          from "react-router-dom";
import { useMarketplace }       from "../../context/MarketplaceContext";
import { useProfile }           from "../../hooks/useProfile";
import {
  CalendarIcon, EditIcon,
} from "../../components/icons/Icons";
import "./Profile.css";

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("fr-FR", { year: "numeric", month: "long" });
}

function StarRating({ value, count }) {  
  const filled = Math.round((value ?? 0) * 2) / 2;
  const full   = Math.floor(filled);
  const hasHalf = filled - full >= 0.5;
  const empty  = 5 - full - (hasHalf ? 1 : 0);
  return (
    <span className="pf-star-row" aria-label={`${value ?? 0} out of 5`}>
      {"★".repeat(full)}
      {hasHalf ? "⯨" : ""}
      {"☆".repeat(empty)}
      {count != null && <span className="pf-star-count">({count})</span>}
    </span>
  );
}

function FieldError({ errors, field }) {
  const msg = errors?.[field]?.[0];
  if (!msg) return null;
  return <p className="pf-field-error">{msg}</p>;
}

function StatsSkeleton() {
  return (
    <div className="pf-stats">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="pf-stat">
          <div className="skeleton" style={{ width: 40, height: 26, borderRadius: 6 }} />
          <div className="skeleton" style={{ width: 52, height: 12, borderRadius: 4, marginTop: 4 }} />
        </div>
      ))}
    </div>
  );
}

function EditProfileForm({ profile, onSubmit, loading, error, success, fieldErrors }) {
  const [name, setName]   = useState(profile?.name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");

  useEffect(() => {
    if (profile) {
      setName(profile.name ?? "");
      setPhone(profile.phone ?? "");
    }
  }, [profile]);

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit({ name: name.trim(), phone: phone.trim() || null });
  }

  return (
    <form className="pf-form" onSubmit={handleSubmit} noValidate>
      <div className="pf-form__field">
        <label className="pf-form__label" htmlFor="pf-name">
          Nom complet <span className="pf-form__required">*</span>
        </label>
        <input
          id="pf-name"
          className={`pf-form__input ${fieldErrors?.name ? "is-invalid" : ""}`}
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={255}
          required
          placeholder="Votre nom complet"
        />
        <FieldError errors={fieldErrors} field="name" />
      </div>

      <div className="pf-form__field">
        <label className="pf-form__label" htmlFor="pf-email">
          Email address
        </label>
        <input
          id="pf-email"
          className="pf-form__input pf-form__input--readonly"
          type="email"
          value={profile?.email ?? ""}
          readOnly
          aria-readonly="true"
        />
        <p className="pf-form__hint">L'adresse e-mail ne peut pas être modifiée.</p>
      </div>

      <div className="pf-form__field">
        <label className="pf-form__label" htmlFor="pf-phone">
          Phone number
        </label>
        <input
          id="pf-phone"
          className={`pf-form__input ${fieldErrors?.phone ? "is-invalid" : ""}`}
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          maxLength={20}
          placeholder="ex. +212 612 345 678"
        />
        <FieldError errors={fieldErrors} field="phone" />
      </div>

      {error   && <p className="pf-form__banner pf-form__banner--error">{error}</p>}
      {success && <p className="pf-form__banner pf-form__banner--success">{success}</p>}

      <button className="pf-form__submit" type="submit" disabled={loading}>
        {loading ? "Enregistrement…" : "Enregistrer les modifications"}
      </button>
    </form>
  );
}

function ChangePasswordForm({ onSubmit, loading, error, success, fieldErrors }) {
  const [current, setCurrent] = useState("");
  const [next,    setNext]    = useState("");
  const [confirm, setConfirm] = useState("");

  useEffect(() => {
    if (success) { setCurrent(""); setNext(""); setConfirm(""); }
  }, [success]);

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit({ current_password: current, new_password: next, new_password_confirmation: confirm });
  }

  return (
    <form className="pf-form" onSubmit={handleSubmit} noValidate>
      <div className="pf-form__field">
        <label className="pf-form__label" htmlFor="pf-cur-pw">
          Mot de passe actuel <span className="pf-form__required">*</span>
        </label>
        <input
          id="pf-cur-pw"
          className={`pf-form__input ${fieldErrors?.current_password ? "is-invalid" : ""}`}
          type="password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          autoComplete="current-password"
          required
          placeholder="Votre mot de passe actuel"
        />
        <FieldError errors={fieldErrors} field="current_password" />
      </div>

      <div className="pf-form__field">
        <label className="pf-form__label" htmlFor="pf-new-pw">
          Nouveau mot de passe <span className="pf-form__required">*</span>
        </label>
        <input
          id="pf-new-pw"
          className={`pf-form__input ${fieldErrors?.new_password ? "is-invalid" : ""}`}
          type="password"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          autoComplete="new-password"
          required
          minLength={8}
          placeholder="Au moins 8 caractères"
        />
        <FieldError errors={fieldErrors} field="new_password" />
      </div>

      <div className="pf-form__field">
        <label className="pf-form__label" htmlFor="pf-conf-pw">
          Confirmer le nouveau mot de passe <span className="pf-form__required">*</span>
        </label>
        <input
          id="pf-conf-pw"
          className={`pf-form__input ${fieldErrors?.new_password_confirmation ? "is-invalid" : ""}`}
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          required
          placeholder="Répétez le nouveau mot de passe"
        />
        <FieldError errors={fieldErrors} field="new_password_confirmation" />
      </div>

      {error   && <p className="pf-form__banner pf-form__banner--error">{error}</p>}
      {success && <p className="pf-form__banner pf-form__banner--success">{success}</p>}

      <button className="pf-form__submit" type="submit" disabled={loading}>
        {loading ? "Mise à jour…" : "Mettre à jour le mot de passe"}
      </button>
    </form>
  );
}

const SECTIONS = [
  { key: "overview",  label: "Aperçu"              },
  { key: "edit",      label: "Modifier le profil"  },
  { key: "password",  label: "Changer le mot de passe" },
];

function Profile({ onSell }) {
  const navigate = useNavigate();
  const { currentUser, favorites } = useMarketplace();

  const {
    profile, profileLoading, profileError,
    stats,   statsLoading,
    submitProfileUpdate, updateLoading, updateError, updateSuccess, updateFieldErrors,
    submitPasswordChange, pwLoading, pwError, pwSuccess, pwFieldErrors,
  } = useProfile();

  const [activeSection, setActiveSection] = useState("overview");

  const displayName  = profile?.name  ?? currentUser?.name  ?? "";
  const displayEmail = profile?.email ?? currentUser?.email ?? "";
  const initials     = currentUser?.initials ?? displayName.slice(0, 2).toUpperCase();
  const avatarColor  = currentUser?.color ?? "#e8d5c4";
  const joinedDate   = profile?.created_at
    ? formatDate(profile.created_at)
    : currentUser?.joinedYear ? String(currentUser.joinedYear) : "";

  return (
    <div className="pf-page">
      <div className="pf-page__inner">

        {/* ── Hero ──────────────────────────────────────────────────────── */}
        <div className="pf-hero">
          {profileLoading
            ? <div className="pf-hero__avatar skeleton" style={{ background: "transparent" }} />
            : <div className="pf-hero__avatar" style={{ background: avatarColor }}>{initials}</div>
          }

          <div className="pf-hero__info">
            {profileLoading ? (
              <>
                <div className="skeleton" style={{ width: 180, height: 24, borderRadius: 6 }} />
                <div className="skeleton" style={{ width: 220, height: 14, borderRadius: 4, marginTop: 8 }} />
              </>
            ) : profileError ? (
              <p className="pf-hero__error">Impossible de charger le profil</p>
            ) : (
              <>
                <h1 className="pf-hero__name">{displayName}</h1>
                <p className="pf-hero__email">{displayEmail}</p>
                {profile?.phone && <p className="pf-hero__phone">📞 {profile.phone}</p>}
                {joinedDate && (
                  <span className="pf-meta-pill">
                    <CalendarIcon />Membre depuis {joinedDate}
                  </span>
                )}
              </>
            )}
          </div>

          <div className="pf-hero__ctas">
            <button
              className="pf-hero__edit-btn"
              onClick={() => setActiveSection("edit")}
              aria-label="Modifier le profil"
            >
              <EditIcon /> Edit
            </button>
            <button className="pf-hero__sell-btn" onClick={onSell}>
              + List an item
            </button>
          </div>
        </div>

        {/* ── Stats ─────────────────────────────────────────────────────── */}
        {statsLoading ? <StatsSkeleton /> : stats ? (
          <div className="pf-stats">
            <div className="pf-stat">
              <p className="pf-stat__value">{stats.total_sales ?? 0}</p>
              <p className="pf-stat__label">Ventes</p>
            </div>
            <div className="pf-stat">
              <p className="pf-stat__value">{stats.total_purchases ?? 0}</p>
              <p className="pf-stat__label">Achats</p>
            </div>
            <div className="pf-stat">
              <p className="pf-stat__value">{favorites.length}</p>
              <p className="pf-stat__label">Sauvegardés</p>
            </div>
            <div className="pf-stat pf-stat--rating">
              <StarRating value={stats.ratings?.seller?.avg ?? 0} count={stats.ratings?.seller?.count ?? 0} />
              <p className="pf-stat__label">Note vendeur</p>
            </div>
          </div>
        ) : null}

        {/* ── Quick links ───────────────────────────────────────────────── */}
        <div className="pf-quick-links">
          <button className="pf-quick-link" onClick={() => navigate("/mes-produits")}>
            <span className="pf-quick-link__icon">🛍️</span>
            <span>Mes Produits</span>
            <span className="pf-quick-link__arrow">→</span>
          </button>
          <button className="pf-quick-link" onClick={() => navigate("/commandes")}>
            <span className="pf-quick-link__icon">🛍️</span>
            <span>Mes commandes</span>
            <span className="pf-quick-link__arrow">→</span>
          </button>
          <button className="pf-quick-link" onClick={() => navigate("/commandes-recues")}>
            <span className="pf-quick-link__icon">🏷️</span>
            <span>Commandes reçues</span>
            <span className="pf-quick-link__arrow">→</span>
          </button>

        </div>

        {/* ── Settings panel ────────────────────────────────────────────── */}
        <div className="pf-panel">
          <div className="pf-panel__nav" role="tablist">
            {SECTIONS.map(({ key, label }) => (
              <button
                key={key}
                role="tab"
                aria-selected={activeSection === key}
                className={`pf-panel__nav-btn ${activeSection === key ? "is-active" : ""}`}
                onClick={() => setActiveSection(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="pf-panel__body" role="tabpanel">
            {activeSection === "overview" && (
              <div className="pf-overview animate-fade-up">
                <h2 className="pf-overview__title">Détails du compte</h2>
                {profileLoading ? (
                  <div className="pf-overview__rows">
                    {[140, 200, 160].map((w, i) => (
                      <div key={i} className="pf-overview__row">
                        <div className="skeleton" style={{ width: 80, height: 12, borderRadius: 4 }} />
                        <div className="skeleton" style={{ width: w, height: 14, borderRadius: 4 }} />
                      </div>
                    ))}
                  </div>
                ) : profileError ? (
                  <p className="pf-form__banner pf-form__banner--error">{profileError}</p>
                ) : (
                  <div className="pf-overview__rows">
                    <div className="pf-overview__row">
                      <span className="pf-overview__key">Nom</span>
                      <span className="pf-overview__val">{profile?.name ?? "—"}</span>
                    </div>
                    <div className="pf-overview__row">
                      <span className="pf-overview__key">E-mail</span>
                      <span className="pf-overview__val">{profile?.email ?? "—"}</span>
                    </div>
                    <div className="pf-overview__row">
                      <span className="pf-overview__key">Téléphone</span>
                      <span className="pf-overview__val">{profile?.phone ?? "—"}</span>
                    </div>
                    <div className="pf-overview__row">
                      <span className="pf-overview__key">Membre depuis</span>
                      <span className="pf-overview__val">{joinedDate || "—"}</span>
                    </div>
                    {stats && (
                      <>
                        <div className="pf-overview__row">
                          <span className="pf-overview__key">Note acheteur</span>
                          <span className="pf-overview__val">
                            <StarRating value={stats.ratings?.buyer?.avg ?? 0} count={stats.ratings?.buyer?.count ?? 0} />
                          </span>
                        </div>
                        <div className="pf-overview__row">
                          <span className="pf-overview__key">Note vendeur</span>
                          <span className="pf-overview__val">
                            <StarRating value={stats.ratings?.seller?.avg ?? 0} count={stats.ratings?.seller?.count ?? 0} />
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                )}
                <button className="pf-overview__edit-cta" onClick={() => setActiveSection("edit")}>
                  Edit profile info →
                </button>
              </div>
            )}

            {activeSection === "edit" && (
              <div className="animate-fade-up">
                <h2 className="pf-section-title">Modifier le profil</h2>
                <p className="pf-section-sub">Mettez à jour votre nom et numéro de téléphone.</p>
                <EditProfileForm
                  profile={profile}
                  onSubmit={submitProfileUpdate}
                  loading={updateLoading}
                  error={updateError}
                  success={updateSuccess}
                  fieldErrors={updateFieldErrors}
                />
              </div>
            )}

            {activeSection === "password" && (
              <div className="animate-fade-up">
                <h2 className="pf-section-title">Changer le mot de passe</h2>
                <p className="pf-section-sub">Choisissez un mot de passe fort d'au moins 8 caractères.</p>
                <ChangePasswordForm
                  onSubmit={submitPasswordChange}
                  loading={pwLoading}
                  error={pwError}
                  success={pwSuccess}
                  fieldErrors={pwFieldErrors}
                />
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

export default Profile;
