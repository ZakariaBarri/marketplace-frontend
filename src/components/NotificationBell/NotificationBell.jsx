/* ─────────────────────────────────────────────────────────────────────────────
   NotificationBell.jsx
───────────────────────────────────────────────────────────────────────────── */

import { useState, useRef, useEffect, useCallback } from "react";
import { useNotificationContext }                   from "../../context/NotificationContext";
import "./NotificationBell.css";

/* ── Icons ────────────────────────────────────────────────────────────────── */

function BellIcon({ animate }) {
  return (
    <svg
      className={`nb-bell-svg ${animate ? "nb-bell-svg--ring" : ""}`}
      width="20" height="20" viewBox="0 0 24 24"
      fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    >
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function OrderIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

function CheckAllIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
      <polyline points="24 6 13 17" />
    </svg>
  );
}

/* ── Avatar initials ──────────────────────────────────────────────────────── */

function BuyerAvatar({ buyer }) {
  if (!buyer?.name) {
    return (
      <div className="nb-item__avatar nb-item__avatar--default">
        <OrderIcon />
      </div>
    );
  }

  const initials = buyer.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="nb-item__avatar nb-item__avatar--buyer" title={buyer.name}>
      {initials}
    </div>
  );
}

/* ── NotificationItem ─────────────────────────────────────────────────────── */

function NotificationItem({ notification, onRead }) {
  const handleClick = () => {
    if (!notification.is_read) onRead(notification.id);
  };

  return (
    <div
      className={`nb-item ${!notification.is_read ? "nb-item--unread" : ""}`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && handleClick()}
    >
      {/* Avatar: buyer initials or default order icon */}
      <div className="nb-item__icon-wrap">
        <BuyerAvatar buyer={notification.buyer} />
        {!notification.is_read && <span className="nb-item__unread-dot" />}
      </div>

      <div className="nb-item__body">
        {/* Message already contains buyer name from backend */}
        <p className="nb-item__message">{notification.message}</p>

        {/* Order ID reference */}
        {notification.order_id && (
          <span className="nb-item__order-ref">Commande n°{notification.order_id}</span>
        )}

        <span className="nb-item__time">{notification.time_ago}</span>
      </div>
    </div>
  );
}

/* ── Skeleton ─────────────────────────────────────────────────────────────── */

function SkeletonItem() {
  return (
    <div className="nb-skeleton">
      <div className="nb-skeleton__icon" />
      <div className="nb-skeleton__lines">
        <div className="nb-skeleton__line nb-skeleton__line--long" />
        <div className="nb-skeleton__line nb-skeleton__line--short" />
      </div>
    </div>
  );
}

/* ── Main component ───────────────────────────────────────────────────────── */

export default function NotificationBell() {
  const {
    items, unreadCount, loading, loadingMore,
    error, hasMore,
    markRead, markAllAsRead, loadMore,
  } = useNotificationContext();

  const [open,    setOpen]    = useState(false);
  const [animate, setAnimate] = useState(false);
  const wrapRef               = useRef(null);
  const prevCountRef          = useRef(unreadCount);

  /* Ring animation on new notification */
  useEffect(() => {
    if (unreadCount > prevCountRef.current) {
      setAnimate(true);
      const t = setTimeout(() => setAnimate(false), 1000);
      prevCountRef.current = unreadCount;
      return () => clearTimeout(t);
    }
    prevCountRef.current = unreadCount;
  }, [unreadCount]);

  /* Close on outside click */
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  /* Close on Escape */
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open]);

  const toggleOpen = useCallback(() => setOpen((v) => !v), []);

  return (
    <div className="nb-wrap" ref={wrapRef}>

      {/* Bell button */}
      <button
        className={`nav__icon-btn nb-btn ${open ? "nb-btn--open" : ""}`}
        onClick={toggleOpen}
        aria-label={`Notifications${unreadCount > 0 ? ` — ${unreadCount} non lu${unreadCount > 1 ? "s" : ""}` : ""}`}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <BellIcon animate={animate} />
        {unreadCount > 0 && (
          <span className="nav__badge nav__badge--alert nb-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="nb-dropdown" role="menu">

          {/* Header */}
          <div className="nb-header">
            <h3 className="nb-header__title">Notifications</h3>
            {unreadCount > 0 && (
              <button className="nb-header__read-all" onClick={markAllAsRead}>
                <CheckAllIcon />
                Tout marquer comme lu
              </button>
            )}
          </div>

          {/* Unread pill */}
          {unreadCount > 0 && (
            <div className="nb-unread-pill">
              {unreadCount} non lu{unreadCount > 1 ? "s" : ""}
            </div>
          )}

          {/* List */}
          <div className="nb-list">
            {loading ? (
              <><SkeletonItem /><SkeletonItem /><SkeletonItem /></>
            ) : error ? (
              <div className="nb-state nb-state--error">⚠️ Impossible de charger les notifications</div>
            ) : items.length === 0 ? (
              <div className="nb-state nb-state--empty">
                <div className="nb-empty-icon">🔔</div>
                <p>Vous êtes à jour !</p>
                <span>Aucune notification pour l'instant</span>
              </div>
            ) : (
              items.map((n) => (
                <NotificationItem key={n.id} notification={n} onRead={markRead} />
              ))
            )}
          </div>

          {/* Load more */}
          {hasMore && !loading && (
            <div className="nb-footer">
              <button className="nb-load-more" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? <span className="nb-spinner" /> : "Charger plus"}
              </button>
            </div>
          )}

        </div>
      )}
    </div>
  );
}
