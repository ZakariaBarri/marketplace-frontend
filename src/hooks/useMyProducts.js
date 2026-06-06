/* ─────────────────────────────────────────────────────────────────────────────
   hooks/useMyProducts.js
   Fetches the authenticated user's own listings from GET /api/my-products.
   Auth check is handled inside getMyProducts() — no token = instant error.
───────────────────────────────────────────────────────────────────────────── */

import { useState, useEffect, useCallback, useRef } from "react";
import { getMyProducts } from "../api/products.js";
import { getToken }      from "../api/client.js";

export function useMyProducts() {
  const [myProducts, setMyProducts] = useState([]);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const fetchMyProducts = useCallback(async () => {
    // Skip when not logged in — avoids a pointless network call
    if (!getToken()) {
      setMyProducts([]);
      return;
    }

    setLoading(true);
    setError("");

    const { data, error: err } = await getMyProducts();

    if (!mountedRef.current) return;

    if (err) {
      setError(err);
      setMyProducts([]);
    } else {
      setMyProducts(data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchMyProducts(); }, [fetchMyProducts]);

  return { myProducts, loading, error, refetch: fetchMyProducts };
}
