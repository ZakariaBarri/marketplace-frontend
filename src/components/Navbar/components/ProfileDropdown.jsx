import { useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ProfileMenuIcon, ListingsMenuIcon, OrdersMenuIcon,
  SettingsMenuIcon, LogoutMenuIcon, AdminDashboardIcon,
} from "./NavbarIcons";

export default function ProfileDropdown({ currentUser, onClose, authLogout }) {
  const navigate    = useNavigate();
  const dropdownRef = useRef(null);
  const isAdmin     = currentUser.role === "admin";

  useEffect(() => {
    dropdownRef.current?.querySelector("[role='menuitem']")?.focus();
  }, []);

  const handleKeyDown = useCallback((e) => {
    const items = [...(dropdownRef.current?.querySelectorAll("[role='menuitem']") || [])];
    const idx   = items.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(idx + 1) % items.length]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); items[(idx - 1 + items.length) % items.length]?.focus(); }
    else if (e.key === "Escape") { onClose(); }
  }, [onClose]);

  const go = useCallback((path) => { onClose(); navigate(path); }, [navigate, onClose]);

  return (
    <div ref={dropdownRef} className="nav__dropdown" role="menu" aria-label="Menu profil" onKeyDown={handleKeyDown}>
      <div className="nav__dropdown-header">
        <span className="nav__dropdown-avatar" style={{ background: currentUser.color }}>
          {currentUser.initials}
        </span>
        <div className="nav__dropdown-user-info">
          <span className="nav__dropdown-username">@{currentUser.name}</span>
          <span className="nav__dropdown-email">{currentUser.email}</span>
        </div>
      </div>

      <div className="nav__dropdown-divider" role="separator" />

      <button className="nav__dropdown-item" role="menuitem" onClick={() => go("/profil")}>
        <span className="nav__dropdown-item-icon"><ProfileMenuIcon /></span>Profil
      </button>
      <button className="nav__dropdown-item" role="menuitem" onClick={() => go("/mes-produits")}>
        <span className="nav__dropdown-item-icon"><ListingsMenuIcon /></span>Mes produits
      </button>
      <button className="nav__dropdown-item" role="menuitem" onClick={() => go("/commandes")}>
        <span className="nav__dropdown-item-icon"><OrdersMenuIcon /></span>Mes commandes
      </button>
      <button className="nav__dropdown-item" role="menuitem" onClick={() => go("/commandes-recues")}>
        <span className="nav__dropdown-item-icon"><OrdersMenuIcon /></span>Commandes reçues
      </button>


      {isAdmin && (
        <>
          <div className="nav__dropdown-divider" role="separator" />
          <button className="nav__dropdown-item nav__dropdown-item--admin" role="menuitem" onClick={() => go("/admin")}>
            <span className="nav__dropdown-item-icon"><AdminDashboardIcon /></span>Panneau d'administration
          </button>
        </>
      )}

      <div className="nav__dropdown-divider" role="separator" />

      <button
        className="nav__dropdown-item nav__dropdown-item--danger"
        role="menuitem"
        onClick={() => { onClose(); authLogout(); }}
      >
        <span className="nav__dropdown-item-icon"><LogoutMenuIcon /></span>Déconnexion
      </button>
    </div>
  );
}
