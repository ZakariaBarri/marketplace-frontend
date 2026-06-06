import { useState, useCallback } from "react";
import { api } from "../api/client";
import { useMarketplace } from "../context/MarketplaceContext";
import { useProductById } from "./useProductById";
import { useAddresses } from "./useAddresses";
import { createOrder } from "../api/orders";

/* ─────────────────────────────────────────────────────────────────────────────
   useCheckout
   Single hook that drives the /checkout/:productId page.

   Composes three concerns:
   ① Product data     — GET /api/products/:id   (via useProductById)
   ② Address list     — GET /api/me/addresses   (via useAddresses)
   ③ Order creation   — POST /api/orders        (local submit logic)

   Address selection state is owned by useAddresses (single source of truth).
   useCheckout wires validation on top before the POST fires.

   State shape returned
   ────────────────────
   product           {object|null}
   productLoading    {boolean}
   productError      {string}

   addresses         {object[]}
   addressesLoading  {boolean}
   addressesError    {string}
   refetchAddresses  {() => Promise}

   selectedAddressId {number|string|null}
   selectAddress     {(id) => void}

   submitOrder       {() => Promise<void>}
   orderLoading      {boolean}
   orderError        {string}   — API / network error
   fieldError        {string}   — validation error (e.g. no address selected)
   orderSuccess      {boolean}
   createdOrder      {object|null}

   isReady           {boolean}  — true when both product + addresses are loaded
─────────────────────────────────────────────────────────────────────────────── */

export function useCheckout(productId) {
  const { currentUser, buyItem } = useMarketplace();

  /* ── ① Product ─────────────────────────────────────────────────────────── */
  const {
    product,
    loading: productLoading,
    error:   productError,
  } = useProductById(productId);

  /* ── ② Addresses + selection (single source of truth in useAddresses) ── */
  const {
    addresses,
    loading:          addressesLoading,
    error:            addressesError,
    refetch:          refetchAddresses,
    selectedAddressId,   // ← owned by useAddresses
    selectAddress,       // ← setSelectedAddressId(address.id)
  } = useAddresses(currentUser);

  /* ── ③ Order submission state ──────────────────────────────────────────── */
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError,   setOrderError]   = useState("");
  const [fieldError,   setFieldError]   = useState("");
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);

  /* ── Wrap selectAddress to clear field-level error on pick ─────────────── */
  const handleSelectAddress = useCallback((id) => {
    selectAddress(id);         // setSelectedAddressId(address.id)
    setFieldError("");
  }, [selectAddress]);

  /* ── When a new address is saved: re-fetch list then auto-select it ────── */
  function handleAddressCreated(newAddr) {
    // Optimistic: select immediately for instant feedback
    selectAddress(newAddr.id);
    // Then sync with server list
    refetchAddresses();
  }

  /* ── Submit — POST /api/orders ─────────────────────────────────────────── */
  const submitOrder = useCallback(async () => {

    // ── Validate before order ──
    if (!selectedAddressId) {
      setFieldError("Veuillez sélectionner une adresse de livraison.");  // showError equivalent
      return;
    }
    if (!product) {
      setOrderError("Produit introuvable. Veuillez revenir en arrière et réessayer.");
      return;
    }
    if (!currentUser) {
      setOrderError("Vous devez être connecté pour passer une commande.");
      return;
    }

    setOrderLoading(true);
    setOrderError("");
    setFieldError("");

    /* Try real backend first */
    const { data: apiData, error: apiError } = await api.post("/orders", {
      product_id:  product.id,
      addresse_id: selectedAddressId,  // Laravel field name (note spelling)
    });

    if (!apiError && apiData) {
      await buyItem(product);
      setCreatedOrder(apiData);
      setOrderSuccess(true);
      setOrderLoading(false);
      return;
    }

    /* API error — show message */
    setOrderError(apiError || "Impossible de passer la commande. Veuillez réessayer.");
    setOrderLoading(false);
  }, [selectedAddressId, product, currentUser, buyItem]);

  /* ── Derived: page ready when both fetches complete and product exists ── */
  const isReady = !productLoading && !addressesLoading && !!product;

  return {
    /* product */
    product,
    productLoading,
    productError,

    /* addresses */
    addresses,
    addressesLoading,
    addressesError,
    refetchAddresses,

    /* address selection */
    selectedAddressId,
    selectAddress: handleSelectAddress,

    /* address creation helper (for Checkout to pass to AddAddressForm) */
    handleAddressCreated,

    /* order */
    submitOrder,
    orderLoading,
    orderError,
    fieldError,
    orderSuccess,
    createdOrder,

    /* convenience */
    isReady,
  };
}
