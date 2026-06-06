/* ─────────────────────────────────────────────────────────────────────────────
   AddressList
   Clickable address cards with selection highlight, empty state, and
   smooth radio-powered selection UX.
─────────────────────────────────────────────────────────────────────────────── */

const MapPinIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
      fill="currentColor" opacity="0.15"
    />
    <path
      d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
      stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"
    />
    <circle cx="12" cy="9" r="2.5" fill="currentColor" opacity="0.3" />
    <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);

const PhoneIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    />
  </svg>
);

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="8" cy="8" r="8" fill="currentColor" opacity="0.15" />
    <path d="M4.5 8l2.5 2.5 4.5-4.5" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ── Single address card ────────────────────────────────────────────────── */
function AddressCard({ address, selected, onSelect }) {
  const radioId = `addr-${address.id}`;
  return (
    <div className="co-addr-item">
      <input
        type="radio"
        id={radioId}
        name="delivery-address"
        value={address.id}
        checked={selected}
        onChange={() => onSelect(address.id)}
        aria-label={`${address.city} — ${address.line1}`}
      />
      <label htmlFor={radioId} className="co-addr-card">

        {/* Custom radio ring */}
        <span className="co-addr-ring" aria-hidden="true">
          <span className="co-addr-ring__dot" />
        </span>

        {/* Content */}
        <div className="co-addr-card__body">
          <div className="co-addr-card__city">
            <MapPinIcon />
            <span>{address.city}</span>
          </div>
          <p className="co-addr-card__address">{address.line1}</p>
          {address.contact_phone && (
            <div className="co-addr-card__phone">
              <PhoneIcon />
              <span>{address.contact_phone}</span>
            </div>
          )}
        </div>

        {/* Selected badge */}
        {selected && (
          <span className="co-addr-card__check" aria-hidden="true">
            <CheckIcon />
          </span>
        )}
      </label>
    </div>
  );
}

/* ── Main export ─────────────────────────────────────────────────────────── */
export function AddressList({ addresses, selectedId, onSelect }) {
  if (addresses.length === 0) {
    return (
      <div className="co-addr-empty">
        <div className="co-addr-empty__icon">
          <MapPinIcon />
        </div>
        <p className="co-addr-empty__title">Aucune adresse enregistrée</p>
        <p className="co-addr-empty__sub">
          Add a delivery address below to continue with your order.
        </p>
      </div>
    );
  }

  return (
    <div
      className="co-addr-list"
      role="radiogroup"
      aria-label="Choisissez une adresse de livraison"
    >
      {addresses.map((addr, i) => (
        <AddressCard
          key={addr.id}
          address={addr}
          selected={selectedId === addr.id}
          onSelect={onSelect}
          style={{ animationDelay: `${i * 60}ms` }}
        />
      ))}
    </div>
  );
}
