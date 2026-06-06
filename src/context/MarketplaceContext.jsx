import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import * as ProductsAPI  from "../api/products";
import * as AuthAPI      from "../api/auth";
import { registerUnauthorizedHandler } from "../api/client.js";
import { clearProductCache } from "../services/productService.js";

/* ─────────────────────────────────────────────────────────────────────────────
   MarketplaceContext
   ─ Auth      : login / logout / register (Laravel Sanctum)
   ─ Session   : auto-restored on app load via stored Bearer token
   ─ 401s      : auto-logout via registered handler in api/client.js
   ─ Products  : fetched from real API via services/productService.js
   ─ Favorites : localStorage-persisted (no API endpoint yet)
   ─ Listings  : managed via myProducts from API (no localStorage)
───────────────────────────────────────────────────────────────────────────── */

const MarketplaceContext = createContext(null);

/* ── Tiny localStorage helpers ─────────────────────────────────────────────── */
function loadLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function MarketplaceProvider({ children }) {

  /* ── Auth ───────────────────────────────────────────────────────────────── */
  const [currentUser,     setCurrentUser]     = useState(() => AuthAPI.getSession());
  const [authLoading,     setAuthLoading]     = useState(false);
  const [authError,       setAuthError]       = useState("");
  const [authFieldErrors, setAuthFieldErrors] = useState(null);
  const [sessionLoading,  setSessionLoading]  = useState(true);

  /* ── Orders (local UI state — fetched by useOrders in Orders.jsx) ────────── */
  const [orders,     setOrders]     = useState([]);
  const [ordLoading, setOrdLoading] = useState(false);

  /* ── Favorites (localStorage until API endpoint is available) ─────────── */
  const [favorites, setFavorites] = useState(() => loadLocal("thrift_favorites", []));

  useEffect(() => {
    localStorage.setItem("thrift_favorites", JSON.stringify(favorites));
  }, [favorites]);

  /* ── Restore session on app boot ────────────────────────────────────────── */
  useEffect(() => {
    let cancelled = false;
    async function tryRestore() {
      setSessionLoading(true);
      const user = await AuthAPI.restoreSession();
      if (!cancelled) {
        if (user) setCurrentUser(user);
        setSessionLoading(false);
      }
    }
    tryRestore();
    return () => { cancelled = true; };
  }, []);

  /* ── Register 401 handler ────────────────────────────────────────────────── */
  useEffect(() => {
    registerUnauthorizedHandler(() => {
      setCurrentUser(null);
      setOrders([]);
      setAuthError("Votre session a expiré. Veuillez vous reconnecter.");
    });
  }, []);

  /* ── Auth actions ───────────────────────────────────────────────────────── */
  const authLogin = useCallback(async (email, password) => {
    setAuthLoading(true);
    setAuthError("");
    setAuthFieldErrors(null);
    const { data, error } = await AuthAPI.login(email, password);
    setAuthLoading(false);
    if (error) { setAuthError(error); return { success: false, error }; }
    setCurrentUser(data);
    return { success: true, user: data };
  }, []);

  const authLogout = useCallback(async () => {
    await AuthAPI.logout();
    setCurrentUser(null);
    setOrders([]);
    setAuthError("");
    setAuthFieldErrors(null);
  }, []);

  const authLogoutAll = useCallback(async () => {
    await AuthAPI.logoutAll();
    setCurrentUser(null);
    setOrders([]);
    setAuthError("");
    setAuthFieldErrors(null);
  }, []);

  const authRegister = useCallback(async (payload) => {
    setAuthLoading(true);
    setAuthError("");
    setAuthFieldErrors(null);
    const { data, error, fieldErrors } = await AuthAPI.register(payload);
    setAuthLoading(false);
    if (error) {
      setAuthError(error);
      if (fieldErrors) setAuthFieldErrors(fieldErrors);
      return { success: false, error, fieldErrors };
    }
    setCurrentUser(data);
    return { success: true };
  }, []);

  /* ── Favorites ──────────────────────────────────────────────────────────── */
  const toggleFavorite = useCallback((item) => {
    setFavorites((prev) =>
      prev.find((f) => f.id === item.id)
        ? prev.filter((f) => f.id !== item.id)
        : [...prev, item]
    );
  }, []);

  const isFavorite = useCallback(
    (itemId) => favorites.some((f) => f.id === itemId),
    [favorites]
  );

  /* ── Orders ─────────────────────────────────────────────────────────────── */
  const buyItem = useCallback(async (item) => item ?? null, []);

  const updateOrderStatus = useCallback(async (orderId, status) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
  }, []);

  /* ── Listings (create / edit / delete via real API) ─────────────────────── */
  const addListing = useCallback(async (listing) => {
    const { data, error, fieldErrors } = await ProductsAPI.createProduct(listing);
    if (data) clearProductCache();
    return { data: data ?? null, error: error ?? null, fieldErrors: fieldErrors ?? null };
  }, []);

  const editListing = useCallback(async (id, payload) => {
    const { data, error, fieldErrors } = await ProductsAPI.updateProduct(id, payload);
    if (fieldErrors) return { success: false, error, fieldErrors };
    if (error || !data) return { success: false, error, fieldErrors: null };
    clearProductCache();
    return { success: true, data, fieldErrors: null };
  }, []);

  const deleteListing = useCallback(async (id) => {
    const { error } = await ProductsAPI.deleteProduct(id);
    if (error) return { success: false, error };
    clearProductCache();
    return { success: true };
  }, []);

  const requireAuth = useCallback(() => !!currentUser, [currentUser]);

  /* ── Memoised context value ──────────────────────────────────────────────── */
  const value = useMemo(() => ({
    /* Auth */
    currentUser, authLoading, authError, authFieldErrors, sessionLoading,
    authLogin, authLogout, authLogoutAll, authRegister, requireAuth,
    /* Favorites */
    favorites, toggleFavorite, isFavorite,
    /* Orders */
    orders, ordLoading, buyItem, updateOrderStatus,
    /* Listings */
    addListing, editListing, deleteListing,
  }), [
    currentUser, authLoading, authError, authFieldErrors, sessionLoading,
    authLogin, authLogout, authLogoutAll, authRegister, requireAuth,
    favorites, toggleFavorite, isFavorite,
    orders, ordLoading, buyItem, updateOrderStatus,
    addListing, editListing, deleteListing,
  ]);

  return (
    <MarketplaceContext.Provider value={value}>
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error("useMarketplace must be used inside MarketplaceProvider");
  return ctx;
}
