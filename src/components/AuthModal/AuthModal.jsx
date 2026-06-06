import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useMarketplace } from "../../context/MarketplaceContext";
import "./AuthModal.css";

/* ─────────────────────────────────────────────────────────────────────────────
   AuthModal — Login / Register sheet (v4 — Laravel-aligned)

   Register form sends exactly the five fields Laravel's RegisterRequest requires:
     name · email · phone · password · password_confirmation

   Error handling:
     ─ authError      : top-level banner (network errors, generic 422 message)
     ─ authFieldErrors: per-field inline messages from Laravel's errors object
       e.g. { email: ["already taken"], phone: ["already taken"] }
     ─ localErr       : client-side validation (runs before any API call)

   Priority: localErr > authFieldErrors (field level) > authError (banner)
───────────────────────────────────────────────────────────────────────────── */

/** Returns the first message for a given field key, or null. */
function pickFieldError(fieldErrors, key) {
  if (!fieldErrors) return null;
  const msgs = fieldErrors[key];
  return Array.isArray(msgs) && msgs[0] ? msgs[0] : null;
}

function AuthModal({ open, onClose }) {
  const navigate = useNavigate();

  const {
    authLogin,
    authRegister,
    authLoading,
    authError,
    authFieldErrors,
    sessionLoading,
  } = useMarketplace();

  const [mode,            setMode]            = useState("login");

  /* ── Form fields ── */
  const [name,            setName]            = useState("");
  const [email,           setEmail]           = useState("");
  const [phone,           setPhone]           = useState("");
  const [password,        setPassword]        = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");

  /* ── Client-side validation error (shown in banner) ── */
  const [localErr, setLocalErr] = useState("");

  /* ── Reset form when modal opens/closes ── */
  useEffect(() => {
    if (!open) {
      setName(""); setEmail(""); setPhone("");
      setPassword(""); setPasswordConfirm(""); setLocalErr("");
      setMode("login");
    }
  }, [open]);

  /* ── Clear local error when mode switches ── */
  useEffect(() => { setLocalErr(""); }, [mode]);

  /* ── Close on Escape ── */
  useEffect(() => {
    if (!open) return;
    const handler = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  /* ── Submit ── */
  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setLocalErr("");

      if (mode === "login") {
        const result = await authLogin(email, password);
        if (result?.success) {
          onClose();
          if (result?.user?.role === "admin") {
            navigate("/admin");
          }
        }
        return;
      }

      /* ── Register: client-side pre-checks ── */
      if (!name.trim())   { setLocalErr("Le nom d'affichage est requis.");          return; }
      if (!phone.trim())  { setLocalErr("Le numéro de téléphone est requis.");          return; }
      if (password.length < 6) {
        setLocalErr("Le mot de passe doit contenir au moins 6 caractères."); return;
      }
      if (password !== passwordConfirm) {
        setLocalErr("Les mots de passe ne correspondent pas."); return;
      }

      const result = await authRegister({
        name,
        email,
        phone,
        password,
        password_confirmation: passwordConfirm,   // ← Laravel "confirmed" rule
      });

      if (result?.success) onClose();
    },
    [
      mode, name, email, phone, password, passwordConfirm,
      authLogin, authRegister, onClose,
    ]
  );

  if (!open) return null;

  /* ── Error resolution helpers ── */

  // Top banner: prefer explicit client-side error, then server's top-level message
  const bannerError = localErr || authError;

  // Per-field: only surfaces for register form (login has no field map)
  const fe = mode === "register" ? authFieldErrors : null;

  return (
    <div
      className="auth-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "login" ? "Connexion" : "Créer un compte"}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="auth-modal animate-fade-up">

        <button className="auth-modal__close" onClick={onClose} aria-label="Fermer">
          ✕
        </button>

        {/* ── Header ── */}
        <div className="auth-modal__header">
          <div className="auth-modal__logo-mark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"
                fill="white"
              />
            </svg>
          </div>
          <h2 className="auth-modal__title">
            {mode === "login" ? "Bon retour" : "Rejoindre Thrift"}
          </h2>
          <p className="auth-modal__subtitle">
            {mode === "login"
              ? "Connectez-vous pour acheter, vendre et sauvegarder vos favoris."
              : "Créez un compte pour commencer à acheter et vendre."}
          </p>
        </div>

        {/* ── Top-level error banner ── */}
        {bannerError && (
          <div className="auth-modal__error" role="alert">
            {bannerError}
          </div>
        )}

        {/* ── Form ── */}
        <form className="auth-modal__form" onSubmit={handleSubmit} noValidate>

          {/* ── Name (register only) ── */}
          {mode === "register" && (
            <div className="auth-modal__field">
              <label className="auth-modal__label" htmlFor="auth-name">
                Nom d'affichage
              </label>
              <input
                id="auth-name"
                className={`auth-modal__input${pickFieldError(fe, "name") ? " auth-modal__input--error" : ""}`}
                type="text"
                placeholder="e.g. alex.thrift"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
              />
              {pickFieldError(fe, "name") && (
                <span className="auth-modal__field-error">{pickFieldError(fe, "name")}</span>
              )}
            </div>
          )}

          {/* ── Email ── */}
          <div className="auth-modal__field">
            <label className="auth-modal__label" htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              className={`auth-modal__input${pickFieldError(fe, "email") ? " auth-modal__input--error" : ""}`}
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
            {pickFieldError(fe, "email") && (
              <span className="auth-modal__field-error">{pickFieldError(fe, "email")}</span>
            )}
          </div>

          {/* ── Phone (register only) ── */}
          {mode === "register" && (
            <div className="auth-modal__field">
              <label className="auth-modal__label" htmlFor="auth-phone">
                Phone number
              </label>
              <input
                id="auth-phone"
                className={`auth-modal__input${pickFieldError(fe, "phone") ? " auth-modal__input--error" : ""}`}
                type="tel"
                placeholder="e.g. +1 555 000 0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
                required
              />
              {pickFieldError(fe, "phone") && (
                <span className="auth-modal__field-error">{pickFieldError(fe, "phone")}</span>
              )}
            </div>
          )}

          {/* ── Password ── */}
          <div className="auth-modal__field">
            <label className="auth-modal__label" htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              className={`auth-modal__input${pickFieldError(fe, "password") ? " auth-modal__input--error" : ""}`}
              type="password"
              placeholder={mode === "register" ? "Au moins 6 caractères" : "••••••••"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
            />
            {pickFieldError(fe, "password") && (
              <span className="auth-modal__field-error">{pickFieldError(fe, "password")}</span>
            )}
          </div>

          {/* ── Confirm password (register only) — required by Laravel "confirmed" rule ── */}
          {mode === "register" && (
            <div className="auth-modal__field">
              <label className="auth-modal__label" htmlFor="auth-password-confirm">
                Confirm password
              </label>
              <input
                id="auth-password-confirm"
                className={`auth-modal__input${pickFieldError(fe, "password_confirmation") ? " auth-modal__input--error" : ""}`}
                type="password"
                placeholder="Répétez votre mot de passe"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                autoComplete="new-password"
                required
              />
              {pickFieldError(fe, "password_confirmation") && (
                <span className="auth-modal__field-error">
                  {pickFieldError(fe, "password_confirmation")}
                </span>
              )}
            </div>
          )}

          <button
            type="submit"
            className="auth-modal__submit"
            disabled={authLoading || sessionLoading}
          >
            {authLoading
              ? "Veuillez patienter…"
              : mode === "login" ? "Connexion" : "Créer un compte"}
          </button>
        </form>

        {/* ── Toggle ── */}
        <p className="auth-modal__toggle">
          {mode === "login" ? "Pas encore de compte ?" : "Déjà un compte ?"}{" "}
          <button
            className="auth-modal__toggle-btn"
            onClick={() => setMode(mode === "login" ? "register" : "login")}
            type="button"
          >
            {mode === "login" ? "S'inscrire" : "Se connecter"}
          </button>
        </p>

      </div>
    </div>
  );
}

export default AuthModal;
