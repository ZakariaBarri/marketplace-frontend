import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useLocation } from "react-router-dom";
import { LogoIcon, FavoritesIcon, OrdersIcon, ProfileIcon } from "../icons/Icons";
import { useMarketplace } from "../../context/MarketplaceContext";
import ThemeToggle      from "../ThemeToggle/ThemeToggle";
import NavSearch        from "./components/NavSearch";
import ProfileDropdown  from "./components/ProfileDropdown";
import { CaretIcon }    from "./components/NavbarIcons";
import NotificationBell from "../NotificationBell/NotificationBell";
import "./Navbar.css";

export default function Navbar({ onSell, onAuth }) {
  const location = useLocation();
  const { favorites, orders, currentUser, authLogout } = useMarketplace();

  const [scrolled,    setScrolled]    = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const profileBtnRef   = useRef(null);
  const dropdownWrapRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    const handler = (e) => {
      if (!dropdownWrapRef.current?.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [profileOpen]);

  useEffect(() => { setProfileOpen(false); }, [location.pathname]);

  const isActive      = (path) => location.pathname === path;
  const activeOrders  = orders.filter((o) => o.status !== "delivered" && o.status !== "cancelled").length;
  const pendingOrders = orders.filter((o) => o.status === "pending").length;

  const toggleProfile = useCallback((e) => { e.stopPropagation(); setProfileOpen((v) => !v); }, []);
  const closeProfile  = useCallback(() => { setProfileOpen(false); profileBtnRef.current?.focus(); }, []);
  const handleSell    = useCallback(() => { if (!currentUser) { onAuth?.(); return; } onSell?.(); }, [currentUser, onAuth, onSell]);

  return (
    <nav className={`nav ${scrolled ? "scrolled" : ""}`} aria-label="Navigation principale">
      <div className="nav__inner">

        <Link to="/" className="nav__logo" aria-label="Thrift — accueil">
          <div className="nav__logo-mark"><LogoIcon /></div>
          <span className="nav__logo-wordmark">thrift</span>
        </Link>

        <NavSearch />

        <div className="nav__actions">
          {currentUser ? (
            <>
              <Link to="/favoris" className={`nav__icon-btn ${isActive("/favoris") ? "is-active" : ""}`} aria-label="Articles sauvegardés">
                <FavoritesIcon />
                {favorites.length > 0 && (
                  <span className="nav__badge">{favorites.length > 9 ? "9+" : favorites.length}</span>
                )}
              </Link>

              <Link to="/commandes" className={`nav__icon-btn ${isActive("/commandes") || isActive("/commandes-recues") ? "is-active" : ""}`} aria-label="Mes commandes">
                <OrdersIcon />
                {activeOrders > 0 && (
                  <span className={`nav__badge ${pendingOrders > 0 ? "nav__badge--alert" : ""}`}>
                    {activeOrders > 9 ? "9+" : activeOrders}
                  </span>
                )}
              </Link>

              <NotificationBell />

              <div className="nav__profile-wrap" ref={dropdownWrapRef}>
                <button
                  ref={profileBtnRef}
                  className={`nav__avatar-btn ${isActive("/profil") ? "is-active" : ""} ${profileOpen ? "nav__avatar-btn--open" : ""}`}
                  onClick={toggleProfile}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  aria-label="Ouvrir le menu profil"
                >
                  <span className="nav__user-avatar" style={{ background: currentUser.color }}>
                    {currentUser.initials}
                  </span>
                  <span className="nav__avatar-caret"><CaretIcon open={profileOpen} /></span>
                </button>
                {profileOpen && (
                  <ProfileDropdown
                    currentUser={currentUser}
                    onClose={closeProfile}
                    authLogout={authLogout}
                  />
                )}
              </div>

              <ThemeToggle />
              <button className="nav__sell-btn" onClick={handleSell}>+ Vendre</button>
            </>
          ) : (
            <>
              <button className="nav__icon-btn" onClick={onAuth}><ProfileIcon /></button>
              <ThemeToggle />
              <button className="nav__login-btn" onClick={onAuth}>Connexion</button>
              <button className="nav__sell-btn" onClick={handleSell}>+ Vendre</button>
            </>
          )}
        </div>

      </div>
    </nav>
  );
}
