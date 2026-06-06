import { useState, useEffect, useCallback } from "react";
import { getMyAddresses } from "../api/addresses";

/* ─────────────────────────────────────────────────────────────────────────────
   useAddresses
   Fetches GET /api/me/addresses and exposes address selection logic.

   Data flow
   ─────────
   API response : { success: true, data: [ { id, city, address, contact_phone } ] }
   api client   : unwraps envelope → callers receive the inner array directly
   This hook    : normalizes each item via formatAddress() for consistent shape

   State shape returned
   ────────────────────
   addresses         {object[]}           — normalized list, empty while loading
   loading           {boolean}            — true during initial fetch or refetch
   error             {string}             — "" when no error
   selectedAddressId {number|string|null} — id of the currently selected address
   selectAddress     {(id) => void}       — call to pick an address
   refetch           {() => Promise}      — manually re-trigger the fetch
─────────────────────────────────────────────────────────────────────────────── */

/**
 * Normalizes a raw API address object into a consistent display-ready shape.
 * Maps the API field "address" (street line) → "line1" used throughout the UI.
 *
 * Raw API shape  : { id, city, address, contact_phone }
 * Normalized     : { id, label, full_name, line1, city, country, postal_code, contact_phone }
 */
function formatAddress(raw) {
  return {
    id:            raw.id,
    label:         raw.label         ?? raw.type  ?? "Adresse",
    full_name:     raw.full_name     ?? raw.name  ?? "",
    line1:         raw.line1         ?? raw.address ?? raw.street ?? "",  // API sends "address"
    city:          raw.city          ?? "",
    country:       raw.country       ?? "",
    postal_code:   raw.postal_code   ?? raw.zip   ?? "",
    contact_phone: raw.contact_phone ?? "",
  };
}

export function useAddresses(currentUser) {
  const [addresses,         setAddresses]         = useState([]);
  const [loading,           setLoading]           = useState(false);
  const [error,             setError]             = useState("");

  // Address selection state lives here — co-located with the list it refers to
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  /* ── Core fetch ─────────────────────────────────────────────────────────── */
  const fetchAddresses = useCallback(async () => {
    // No authenticated user → nothing to fetch
    if (!currentUser) {
      setAddresses([]);
      setSelectedAddressId(null);
      setLoading(false);
      setError("");
      return;
    }

    setLoading(true);
    setError("");

    // api client unwraps { success: true, data: [...] } automatically
    // so `data` here equals res.data.data — the raw address array
    const { data, error: apiError } = await getMyAddresses();

    if (apiError) {
      setError(apiError);
      setAddresses([]);
      setLoading(false);
      return;
    }

    if (Array.isArray(data)) {
      // const addresses = res.data.data  ← already unwrapped by api client
      const normalized = data.map(formatAddress);
      setAddresses(normalized);

      // Auto-select the first address when nothing is selected yet.
      // Covers the common case (user has one address) — saves an extra click.
      setSelectedAddressId(prev =>
        prev !== null ? prev : normalized[0]?.id ?? null
      );
    } else {
      setAddresses([]);
    }

    setLoading(false);
  }, [currentUser]);

  /* ── Run on mount and whenever the user identity changes ───────────────── */
  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  /* ── Select address ─────────────────────────────────────────────────────── */
  const selectAddress = useCallback((id) => {
    setSelectedAddressId(id);
  }, []);

  return {
    addresses,
    loading,
    error,
    selectedAddressId,  // ← lifted from useCheckout; single source of truth
    selectAddress,
    refetch: fetchAddresses,
  };
}
