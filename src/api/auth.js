/* ─────────────────────────────────────────────────────────────────────────────
   Auth Service — Laravel Sanctum (token-based)

   Laravel login response (after envelope unwrap by client.js):
     {
       "user":  { "id": 2, "name": "hamid", "email": "...", "role": "user" },
       "token": "2|abc123..."
     }

   client.js automatically unwraps { success, message, data: <payload> }
   so by the time we read `data` here, it already IS the inner payload.

   All functions return { data, error } — same contract as the mock layer.
───────────────────────────────────────────────────────────────────────────── */

import api, { setToken, clearAuth, getToken, SESSION_KEY } from "./client.js";

/* ── Session persistence ─────────────────────────────────────────────────── */

function persistSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

/**
 * Synchronous read — called by MarketplaceContext initial useState.
 * Returns the cached user only when a valid token also exists.
 */
export function getSession() {
  try {
    const token = getToken();
    const raw   = localStorage.getItem(SESSION_KEY);
    if (token && raw) return JSON.parse(raw);
  } catch {
    // Corrupted storage — ignore
  }
  return null;
}

/* ── restoreSession ──────────────────────────────────────────────────────────
   Called once on app boot. Validates stored token against GET /api/user.
   Laravel returns the user object directly (or wrapped in envelope which
   client.js unwraps for us).
   Returns the normalised user, or null if token is stale/missing.          */

export async function restoreSession() {
  const token = getToken();
  if (!token) return null;

  const cached = getSession();

  const { data, error } = await api.get("/user");

  if (error || !data) {
    return cached;
  }

  const raw  = data?.user ?? data;
  const user = normalizeUser(raw);

  persistSession(user);
  return user;
}

/* ── login ───────────────────────────────────────────────────────────────────
   POST /api/login
   After client.js unwraps the envelope the payload is:
     { user: { id, name, email, role }, token: "..." }

   Root cause of the original bug:
     Old code checked data?.token and data?.user, but after the envelope
     { success, message, data: { user, token } } the values were at
     data.data.user and data.data.token — one nesting level too deep.
     client.js now unwraps the envelope, so data IS { user, token }.        */

export async function login(email, password) {
  if (!email?.trim() || !password) {
    return { data: null, error: "Email and password are required." };
  }

  const { data, error } = await api.post("/login", {
    email:    email.trim().toLowerCase(),
    password,
  });

  // Network / server error already has a human message from client.js
  if (error) return { data: null, error };

  // Defensive: validate expected shape
  const token   = data?.token;
  const rawUser = data?.user;

  if (!token) {
    return { data: null, error: "Authentication failed: no token received." };
  }
  if (!rawUser) {
    return { data: null, error: "Authentication failed: no user data received." };
  }

  setToken(token);
  const user = normalizeUser(rawUser);
  persistSession(user);

  return { data: user, error: null };
}

/* ── register ────────────────────────────────────────────────────────────────
   POST /api/register
   Required by Laravel RegisterRequest:
     name, email, phone, password, password_confirmation

   Returns { data: user, error: null, fieldErrors: null }  on success.
   Returns { data: null, error: string, fieldErrors: object|null } on failure.

   fieldErrors mirrors Laravel's validation shape:
     { email: ["Cette adresse e-mail est déjà utilisée."], phone: [...] }
   so the UI can render per-field messages without extra parsing.            */

export async function register({ name, email, phone, password, password_confirmation }) {
  // Light client-side guards — avoids a round-trip for obviously empty fields
  if (!name?.trim())              return { data: null, error: "Name is required.",                 fieldErrors: null };
  if (!email?.trim())             return { data: null, error: "Email is required.",                fieldErrors: null };
  if (!phone?.trim())             return { data: null, error: "Phone number is required.",         fieldErrors: null };
  if (!password)                  return { data: null, error: "Password is required.",             fieldErrors: null };
  if (password.length < 6)        return { data: null, error: "Password must be at least 6 characters.", fieldErrors: null };
  if (!password_confirmation)     return { data: null, error: "Please confirm your password.",    fieldErrors: null };
  if (password !== password_confirmation) {
    return {
      data: null,
      error: "Les mots de passe ne correspondent pas.",
      fieldErrors: { password_confirmation: ["Les mots de passe ne correspondent pas."] },
    };
  }

  const { data, error, fieldErrors } = await api.post("/register", {
    name:                  name.trim(),
    email:                 email.trim().toLowerCase(),
    phone:                 phone.trim(),
    password,
    password_confirmation,
  });

  if (error) return { data: null, error, fieldErrors: fieldErrors ?? null };

  const token   = data?.token;
  const rawUser = data?.user;

  if (!token || !rawUser) {
    return {
      data:        null,
      error:       "Échec de l'inscription : réponse serveur inattendue.",
      fieldErrors: null,
    };
  }

  setToken(token);
  const user = normalizeUser(rawUser);
  persistSession(user);

  return { data: user, error: null, fieldErrors: null };
}



export async function logout() {
  // Fire-and-forget — always clear locally even if server call fails
  try { await api.post("/logout", {}); } catch { /* ignore */ }
  clearAuth();
  return { data: null, error: null };
}

/* ── logoutAll ───────────────────────────────────────────────────────────── */

export async function logoutAll() {
  try { await api.post("/logout-all", {}); } catch { /* ignore */ }
  clearAuth();
  return { data: null, error: null };
}

/* ── normalizeUser ───────────────────────────────────────────────────────────
   Maps the Laravel User shape to the UI's expected shape.
   Safe defaults for any field the backend might not send yet.              */

function normalizeUser(raw) {
  if (!raw || typeof raw !== "object") return null;

  const initials =
    raw.initials ||
    (raw.name || "")
      .trim()
      .split(/[\s._-]+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") ||
    "??";

  return {
    id:         raw.id,
    name:       raw.name        ?? raw.username ?? raw.email?.split("@")[0] ?? "user",
    email:      raw.email       ?? "",
    role:       raw.role        ?? "user",          // "user" | "admin" etc.
    initials,
    color:      raw.color       ?? raw.avatar_color ?? pickColor(raw.id),
    bio:        raw.bio         ?? "",
    location:   raw.location    ?? "",
    joinedYear: raw.joinedYear  ?? raw.joined_year
                                ?? new Date(raw.created_at ?? Date.now()).getFullYear(),
  };
}

/* Deterministic avatar color derived from user id — stable across reloads */
const PALETTE = [
  "#e8d5c4", "#c4d4e8", "#c4e8d4", "#e8c4d4",
  "#d4e8c4", "#d4c4e8", "#e8e4c4", "#c4e8e8",
];

function pickColor(id) {
  const n = String(id ?? "0")
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return PALETTE[n % PALETTE.length];
}
