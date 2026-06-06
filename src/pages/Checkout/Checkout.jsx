import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useCheckout } from "../../hooks/useCheckout";
import { ProductSummary } from "./components/ProductSummary";
import { AddressList } from "./components/AddressList";
import { AddAddressForm } from "./components/AddAddressForm";
import "./Checkout.css";

/* ─────────────────────────────────────────────────────────────────────────────
   Checkout Page  — /checkout/:productId
   UI coordinator — data from useCheckout(), rendered via sub-components.
   API logic untouched.
───────────────────────────────────────────────────────────────────────────── */

/* ── Icons ── */
const ArrowLeftIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const AlertIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M8 5v4M8 10.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

const BagIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"
      stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/>
    <path d="M3 6h18M16 10a4 4 0 01-8 0"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

const PlusIcon = () => (
  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
    <path d="M7.5 2v11M2 7.5h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

const CheckBigIcon = () => (
  <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
    <path d="M7 17.5l6 6 14-13" stroke="#16a34a" strokeWidth="2.4"
      strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const MinusIcon = () => (
  <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
    <path d="M2 7.5h11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
  </svg>
);

/* ── Loading skeleton ── */
function CheckoutSkeleton() {
  return (
    <div className="co-layout">
      <div className="co-panel">
        <div className="co-skel-img skeleton" />
        <div className="co-skel-line co-skel-line--lg skeleton" />
        <div className="co-skel-line co-skel-line--md skeleton" />
        <div className="co-skel-line co-skel-line--sm skeleton" />
        <div className="co-skel-price skeleton" />
      </div>
      <div className="co-panel">
        <div className="co-skel-addr skeleton" />
        <div className="co-skel-addr skeleton" />
        <div className="co-skel-addr skeleton" style={{ opacity: 0.5 }} />
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════════
   Main component
══════════════════════════════════════════════════════════════════════════════ */
function Checkout() {
  const { productId } = useParams();
  const navigate      = useNavigate();

  /* All data & actions from the existing hook — untouched */
  const {
    product, productLoading, productError,
    addresses, addressesLoading, addressesError, refetchAddresses,
    selectedAddressId, selectAddress,
    handleAddressCreated,
    submitOrder, orderLoading, orderError, fieldError, orderSuccess, createdOrder,
    isReady,
  } = useCheckout(productId);

  /* Local UI state — add-address form visibility only */
  const [showAddForm, setShowAddForm] = useState(false);

  /* Redirect after success */
  useEffect(() => {
    if (orderSuccess) {
      const t = setTimeout(() => navigate("/commandes", { replace: true }), 2200);
      return () => clearTimeout(t);
    }
  }, [orderSuccess, navigate]);

  /* Wrap handleAddressCreated to also close the form */
  function onAddressCreated(newAddr) {
    handleAddressCreated(newAddr);  // refetch + optimistic select in hook
    setShowAddForm(false);
  }

  const isLoading = productLoading || addressesLoading;
  const step      = orderSuccess ? "done" : isReady ? "address" : "loading";

  return (
    <main className="co-page" data-page="checkout">

      {/* ── Header ── */}
      <header className="co-page__header">
        <button className="co-back-btn" onClick={() => navigate(-1)} aria-label="Retour">
          <ArrowLeftIcon />
          Back
        </button>
        <h1 className="co-page__title">Demande d’achat</h1>
        <p className="co-page__sub">Vérifiez votre article et choisissez une adresse</p>

        {/* Progress dots */}
        <div className="co-page__step" aria-hidden="true">
          <span className={`co-step-dot ${step !== "loading" ? "co-step-dot--done" : "co-step-dot--active"}`} />
          <span className={`co-step-dot ${step === "address" ? "co-step-dot--active" : step === "done" ? "co-step-dot--done" : ""}`} />
          <span className={`co-step-dot ${step === "done" ? "co-step-dot--active" : ""}`} />
        </div>
      </header>

      {/* ── Loading skeleton ── */}
      {isLoading && <CheckoutSkeleton />}

      {/* ── Product error ── */}
      {!isLoading && productError && (
        <div className="co-layout">
          <div className="co-panel">
            <div className="co-alert co-alert--error" role="alert">
              <AlertIcon />
              <span>{productError}</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Ready ── */}
      {isReady && (
        <div className="co-layout" data-state="ready">

          {/* LEFT — product summary */}
          <ProductSummary product={product} />

          {/* RIGHT — address + actions */}
          <div className="co-right" data-section="address-actions">

            {/* Address panel */}
            <div className="co-panel">
              <p className="co-panel__label">Adresse de livraison</p>

              {/* Addresses error */}
              {addressesError && (
                <div className="co-alert co-alert--error" role="alert"
                  style={{ marginBottom: "var(--sp-4)" }}>
                  <AlertIcon />
                  <span>
                    {addressesError}&nbsp;
                    <button
                      onClick={refetchAddresses}
                      style={{
                        fontWeight: 700, textDecoration: "underline",
                        background: "none", border: "none", cursor: "pointer",
                        color: "inherit", fontSize: "inherit",
                      }}
                    >
                      Retry
                    </button>
                  </span>
                </div>
              )}

              <AddressList
                addresses={addresses}
                selectedId={selectedAddressId}
                onSelect={selectAddress}
              />
            </div>

            {/* Add address toggle / form */}
            {!showAddForm ? (
              <button
                className={`co-add-toggle${showAddForm ? " co-add-toggle--open" : ""}`}
                onClick={() => setShowAddForm(true)}
                type="button"
                aria-expanded={false}
              >
                <PlusIcon />
                Ajouter une adresse
              </button>
            ) : (
              <div>
                {/* Collapse button */}
                <button
                  className="co-add-toggle co-add-toggle--open"
                  onClick={() => setShowAddForm(false)}
                  type="button"
                  aria-expanded={true}
                  style={{ marginBottom: "var(--sp-3)" }}
                >
                  <MinusIcon />
                  Cancel new address
                </button>

                <AddAddressForm
                  onCreated={onAddressCreated}
                  onCancel={() => setShowAddForm(false)}
                />
              </div>
            )}

            {/* Field validation error */}
            {fieldError && (
              <div className="co-alert co-alert--field" role="alert">
                <AlertIcon />
                <span>{fieldError}</span>
              </div>
            )}

            {/* API / network error */}
            {orderError && (
              <div className="co-alert co-alert--error" role="alert">
                <AlertIcon />
                <span>{orderError}</span>
              </div>
            )}

            {/* ── Success panel ── */}
            {orderSuccess ? (
              <div className="co-panel co-success" role="status" aria-live="polite">
                <div className="co-success__icon">
                  <CheckBigIcon />
                </div>
                <div>
                  <p className="co-success__title">Commande passée avec succès</p>
                  <p className="co-success__sub">
                    {createdOrder?.id
                      ? `Commande n°${createdOrder.id} confirmée`
                      : "Votre commande a été confirmée"}
                  </p>
                </div>
                <p className="co-success__sub">Redirection vers vos commandes…</p>
                <div className="co-success__dots" aria-hidden="true">
                  <span /><span /><span />
                </div>
              </div>
            ) : (
              /* ── Confirm button ── */
              <>
                <button
                  className={`co-confirm-btn${orderLoading ? " co-confirm-btn--loading" : ""}`}
                  onClick={submitOrder}
                  disabled={orderLoading || showAddForm || !selectedAddressId}
                  aria-busy={orderLoading}
                  data-action="confirm-order"
                  title={
                    showAddForm ? "Enregistrez ou annulez le formulaire d'adresse d'abord" :
                    !selectedAddressId ? "Sélectionnez une adresse de livraison pour continuer" :
                    undefined
                  }
                >
                  {orderLoading ? (
                    <>
                      <span className="co-btn-spinner" aria-hidden="true" />
                      Traitement en cours…
                    </>
                  ) : (
                    <>
                      <BagIcon />
                      Envoyer la demande
                    </>
                  )}
                </button>
                {!selectedAddressId && !showAddForm && addresses.length > 0 && (
                  <p className="co-confirm-nudge" aria-live="polite">
                    ↑ Sélectionnez une adresse ci-dessus pour continuer
                  </p>
                )}
              </>
            )}

          </div>{/* end .co-right */}

        </div>
      )}{/* end isReady */}

    </main>
  );
}

export default Checkout;
