/* ─────────────────────────────────────────────────────────────────────────────
   hooks/useProductById.js

   Fetches a single product by ID from the real Laravel API.
   Manages loading / error / success states internally.

   Usage (in ProductDetails page):
     const { product, loading, error } = useProductById(id);

   State shape:
     loading  {boolean}       — true while fetching
     error    {string}        — human-readable message, or ""
     product  {object|null}   — normalised product, or null if not yet loaded

   API: does NOT fetch directly — delegates to services/productService.js
───────────────────────────────────────────────────────────────────────────── */

import { useState, useEffect, useRef } from "react";
import { getProductById } from "../services/productService.js";

/**
 * @param {string|number|null} id  — the product ID from the URL params
 */
export function useProductById(id) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(!!id);   // start loading only if id is present
  const [error,   setError]   = useState("");

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (!id) {
      setProduct(null);
      setLoading(false);
      setError("Aucun identifiant produit fourni.");
      return;
    }

    let cancelled = false;

    async function load() {
      setLoading(true);
      setError("");

      const { data, error: err } = await getProductById(id);

      if (cancelled || !mountedRef.current) return;

      if (err) {
        setError(err);
        setProduct(null);
      } else {
        setProduct(data);
        setError("");
      }
      setLoading(false);
    }

    load();
    return () => { cancelled = true; };
  }, [id]);

  return { product, loading, error };
}
