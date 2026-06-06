/* ─────────────────────────────────────────────────────────────────────────────
   API Client — Centralized HTTP layer for Laravel Sanctum backend
   ─ Base URL       : http://127.0.0.1:8000/api
   ─ Auth           : Bearer token auto-attached from localStorage
   ─ 401 guard      : Auto-logout callback registered by AuthContext
   ─ Timeout        : 15s default — requests never hang forever
   ─ Retry          : 1 automatic retry on network-level failures
   ─ Deduplication  : identical in-flight GET requests share one fetch
   ─ Errors         : Normalised to { data, error, fieldErrors } shape

   Laravel response envelopes:
     Standard:   { success, message, data: <payload> }
     Paginated:  { data: [], meta: {}, links: {} }      ← top-level keys

   rawGet() returns the full body for paginated endpoints.
   request() / api.*() unwrap the standard envelope automatically.
───────────────────────────────────────────────────────────────────────────── */

export const BASE_URL = "http://127.0.0.1:8000/api";

export const TOKEN_KEY   = "thrift_token";
export const SESSION_KEY = "thrift_session";

/* ── Config ─────────────────────────────────────────────────────────────── */

const DEFAULT_TIMEOUT_MS = 15_000; // 15 seconds
const MAX_RETRIES        = 1;      // retry once on network failure

/* ── Token helpers ──────────────────────────────────────────────────────── */

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || null;
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(SESSION_KEY);
}

/* ── 401 callback registry ──────────────────────────────────────────────── */

let _onUnauthorized = null;

export function registerUnauthorizedHandler(fn) {
  _onUnauthorized = fn;
}

/* ── In-flight GET deduplication ────────────────────────────────────────────
   Prevents identical GET requests fired at the same moment (e.g. two
   components mounting at the same time) from each making a separate fetch.
   The second caller piggy-backs on the first's promise and gets the same
   result when it resolves.                                                  */

const _inflight = new Map(); // key → Promise

function dedupKey(path, token) {
  return `GET::${path}::${token ?? ""}`;
}

/* ── Envelope helpers ───────────────────────────────────────────────────── */

/**
 * Unwraps the standard Laravel envelope { success, message, data: <payload> }.
 * Falls back to returning the body as-is for responses without a data key.
 */
function unwrapEnvelope(body) {
  if (body && typeof body === "object" && "data" in body) {
    return body.data;
  }
  return body;
}

/**
 * Extracts a human-readable error message from any Laravel error shape.
 */
function extractErrorMessage(body, statusCode) {
  if (!body) return `Request failed (${statusCode})`;

  if (body.errors && typeof body.errors === "object") {
    const firstField = Object.values(body.errors)[0];
    if (Array.isArray(firstField) && firstField[0]) return firstField[0];
  }

  if (body.message && typeof body.message === "string") {
    return body.message;
  }

  return `Request failed (${statusCode})`;
}

/* ── Timeout helper ─────────────────────────────────────────────────────── */

/**
 * Races a fetch promise against an AbortController timeout.
 * Returns { response, aborted } so callers can distinguish timeout from error.
 */
function fetchWithTimeout(url, options, ms = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);

  return fetch(url, { ...options, signal: controller.signal })
    .then((res) => { clearTimeout(timer); return res; })
    .catch((err) => {
      clearTimeout(timer);
      const isTimeout = err?.name === "AbortError";
      throw Object.assign(err, { isTimeout });
    });
}

/* ── Core request wrapper ────────────────────────────────────────────────── */

/**
 * @param {string} path       — e.g. "/login"
 * @param {object} [options]  — fetch options (method, body, headers…)
 * @param {number} [_retry]   — internal retry counter (do not pass manually)
 * @returns {{ data: any, error: string|null, fieldErrors: object|null }}
 */
export async function request(path, options = {}, _retry = 0) {
  const token      = getToken();
  const method     = (options.method ?? "GET").toUpperCase();
  const isFormData = options.body instanceof FormData;
  const isGET      = method === "GET";

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers ?? {}),
  };

  /* ── GET deduplication ── */
  if (isGET) {
    const key = dedupKey(path, token);
    if (_inflight.has(key)) {
      return _inflight.get(key);
    }
    const promise = _doRequest(path, { ...options, method, headers }, _retry);
    _inflight.set(key, promise);
    promise.finally(() => _inflight.delete(key));
    return promise;
  }

  return _doRequest(path, { ...options, method, headers }, _retry);
}

async function _doRequest(path, options, _retry) {
  try {
    const response = await fetchWithTimeout(`${BASE_URL}${path}`, options);

    let body = null;
    try {
      body = await response.json();
    } catch {
      // 204 No Content or non-JSON — leave body as null
    }

    // 401 Unauthorized → force logout
    if (response.status === 401) {
      _onUnauthorized?.();
      return { data: null, error: "Session expired. Please log in again.", fieldErrors: null };
    }

    // Non-2xx → extract error
    if (!response.ok) {
      const fieldErrors =
        body?.errors && typeof body.errors === "object" ? body.errors : null;
      const message = extractErrorMessage(body, response.status);
      return { data: null, error: message, fieldErrors };
    }

    const payload = unwrapEnvelope(body);
    return { data: payload, error: null, fieldErrors: null };

  } catch (err) {
    // Timeout
    if (err.isTimeout) {
      return {
        data: null,
        error: "The request timed out. Please check your connection and try again.",
        fieldErrors: null,
      };
    }

    // Network failure — retry once automatically
    if (_retry < MAX_RETRIES) {
      await new Promise((r) => setTimeout(r, 800)); // brief pause before retry
      return _doRequest(path, options, _retry + 1);
    }

    const message = navigator.onLine
      ? "Impossible de joindre le serveur. Veuillez réessayer."
      : "Pas de connexion Internet. Vérifiez votre réseau.";
    return { data: null, error: message, fieldErrors: null };
  }
}

/* ── rawGet — returns the FULL response body (no envelope unwrap) ────────────
   Use this for paginated Laravel endpoints where the top-level body IS the
   payload: { data: [], meta: {}, links: {} }.
   Also used internally by productService and adminApi.                      */

export async function rawGet(path) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const key = dedupKey(path, token);
  if (_inflight.has(key)) return _inflight.get(key);

  const promise = fetchWithTimeout(`${BASE_URL}${path}`, { method: "GET", headers })
    .then(async (res) => {
      const body = await res.json().catch(() => null);
      if (res.status === 401) {
        _onUnauthorized?.();
        return { data: null, error: "Session expired. Please log in again." };
      }
      if (!res.ok) {
        const msg = body?.message ?? `Request failed (${res.status})`;
        return { data: null, error: msg };
      }
      return { data: body, error: null };
    })
    .catch((err) => {
      if (err.isTimeout) {
        return { data: null, error: "The request timed out. Please try again." };
      }
      const message = navigator.onLine
        ? "Impossible de joindre le serveur. Veuillez réessayer."
        : "Pas de connexion Internet. Vérifiez votre réseau.";
      return { data: null, error: message };
    })
    .finally(() => _inflight.delete(key));

  _inflight.set(key, promise);
  return promise;
}

/* ── Convenience methods ────────────────────────────────────────────────── */

export const api = {
  get:    (path, opts = {}) =>
    request(path, { ...opts, method: "GET" }),

  post:   (path, body, opts = {}) =>
    request(path, { ...opts, method: "POST",  body: JSON.stringify(body) }),

  put:    (path, body, opts = {}) =>
    request(path, { ...opts, method: "PUT",   body: JSON.stringify(body) }),

  patch:  (path, body, opts = {}) =>
    request(path, { ...opts, method: "PATCH", body: JSON.stringify(body) }),

  delete: (path, opts = {}) =>
    request(path, { ...opts, method: "DELETE" }),

  /**
   * POST with a FormData body.
   * Content-Type is intentionally omitted — the browser sets it with the
   * correct multipart/form-data boundary automatically.
   */
  postForm: (path, formData, opts = {}) =>
    request(path, { ...opts, method: "POST", body: formData }),
};

export default api;
