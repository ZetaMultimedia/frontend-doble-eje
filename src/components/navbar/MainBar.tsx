import { useState } from "react";
import { Container } from "react-bootstrap";
import { Link, NavLink } from "react-router-dom";
import logoDark from "@/assets/brand/logo-dark.svg";
import logoLight from "@/assets/brand/logo-light.svg";
import type { NavHrefs, Theme } from "./AppNavbar";
import { SearchBar } from "./SearchBar";
import { ThemeSwitch } from "./ThemeSwitch";

interface MainBarProps {
  cartCount?: number;
  unreadNotifications?: number;
  onSearch: (query: string) => void;
  hrefs: NavHrefs;
  menuOpen: boolean;
  onToggleMenu: () => void;
  theme: Theme;
  onToggleTheme: () => void;
  showThemeSwitch?: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isMasterAdmin: boolean;
  onLogout: () => void;
}

export function MainBar({
  cartCount = 0,
  unreadNotifications = 0,
  onSearch,
  hrefs,
  menuOpen,
  onToggleMenu,
  theme,
  onToggleTheme,
  showThemeSwitch = true,
  isAuthenticated,
  isAdmin,
  isMasterAdmin,
  onLogout,
}: MainBarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const logoSrc = theme === "dark" ? logoLight : logoDark;
  const mainNavItems: { label: string; to: string }[] = [
    { label: "INICIO", to: hrefs.home },
    { label: "CATÁLOGO", to: hrefs.catalog },
    { label: "ARMAR KIT", to: hrefs.kit },
    { label: "NOSOTROS", to: hrefs.about },
    { label: "CONTACTO", to: hrefs.contact },
  ];

  return (
    <div className="navbar-doble__mainbar">
      <Container className="navbar-doble__mainbar-inner">
        <button
          type="button"
          className="navbar-doble__menu-toggle"
          aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuOpen}
          aria-controls="navbar-doble-nav"
          onClick={onToggleMenu}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            {menuOpen ? (
              <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            )}
          </svg>
        </button>

        <Link className="navbar-doble__brand" to={hrefs.home} aria-label="Ir al inicio">
          <img
            className="navbar-doble__logo"
            src={logoSrc}
            alt="Isotipo DOBLE EJE TOOLS"
          />
          <span className="navbar-doble__brand-name">
            <span className="navbar-doble__brand-title">DOBLE EJE</span>
            <span className="navbar-doble__brand-subtitle">TOOLS</span>
          </span>
        </Link>

        <SearchBar open={searchOpen} onSubmit={onSearch} />

        <nav className="navbar-doble__main-nav" aria-label="Navegación principal">
          {mainNavItems.map(({ label, to }) => (
            <NavLink
              key={to}
              to={to}
              end={to === hrefs.home}
              className={({ isActive }) => `navbar-doble__main-nav-link${isActive ? " active" : ""}`}
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar-doble__actions" aria-label="Accesos de usuario">
          <button
            type="button"
            className="navbar-doble__action navbar-doble__action--button navbar-doble__search-toggle"
            aria-label={searchOpen ? "Cerrar buscador" : "Abrir buscador"}
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((open) => !open)}
          >
            <svg className="navbar-doble__action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                d="M10.5 4a6.5 6.5 0 1 0 4.02 11.6l3.44 3.44 1.06-1.06-3.44-3.44A6.5 6.5 0 0 0 10.5 4zm0 1.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"
                fill="currentColor"
              />
            </svg>
          </button>

          {isAuthenticated && (
            <Link
              className="navbar-doble__action navbar-doble__action--notifications"
              to={hrefs.notifications}
              aria-label={`Notificaciones${unreadNotifications ? `, ${unreadNotifications} sin leer` : ""}`}
            >
              <span className="navbar-doble__notification-icon">
                <svg className="navbar-doble__action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {unreadNotifications > 0 && <span className="navbar-doble__notification-count">{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>}
              </span>
              <span className="navbar-doble__action-label">Notificaciones</span>
            </Link>
          )}

          <button
            type="button"
            className="navbar-doble__action navbar-doble__action--button navbar-doble__action--favorites"
            aria-label="Favoritos (próximamente)"
            disabled
          >
            <span className="navbar-doble__cart-box">
              <svg className="navbar-doble__action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                className="navbar-doble__heart-fill"
                d="M12 20.3 4.65 13A5.2 5.2 0 0 1 12 5.64 5.2 5.2 0 0 1 19.35 13L12 20.3z"
              />
              <path
                className="navbar-doble__heart-outline"
                d="M12 20.3 4.65 13A5.2 5.2 0 0 1 12 5.64 5.2 5.2 0 0 1 19.35 13L12 20.3zm0-2.12 6.3-6.25a3.7 3.7 0 1 0-5.23-5.23L12 7.77 10.93 6.7A3.7 3.7 0 1 0 5.7 11.93L12 18.18z"
                fill="currentColor"
              />
              </svg>
            </span>
          </button>

          {!isMasterAdmin && (
            <a className="navbar-doble__action navbar-doble__action--cart" href={hrefs.cart} aria-label="Mi carrito">
              <span className="navbar-doble__cart-box">
                <svg className="navbar-doble__action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path
                    d="M7 18a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM3 4h2l.6 2H20a1 1 0 0 1 .96 1.27l-1.5 5A1 1 0 0 1 18.5 13H8.42l-.35 1.4.03.1H19v1.5H7.5a1 1 0 0 1-.97-1.24L7.2 12.1 5.1 5.5H3V4zm3.2 3.5.97 4h10.86l1.2-4H6.2z"
                    fill="currentColor"
                  />
                </svg>
                {cartCount > 0 && <span className="navbar-doble__cart-count">{cartCount}</span>}
              </span>
            </a>
          )}

          {isAuthenticated ? (
            <Link className="navbar-doble__action navbar-doble__action--account" to={hrefs.account}>
              <svg className="navbar-doble__action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 1.5c-3.32 0-6 2.02-6 4.5V20h12v-2c0-2.48-2.68-4.5-6-4.5zm0 1.5c2.6 0 4.5 1.44 4.5 3v.5h-9V18c0-1.56 1.9-3 4.5-3z"
                  fill="currentColor"
                />
              </svg>
              <span className="navbar-doble__action-label">Mi Cuenta</span>
            </Link>
          ) : (
            <Link className="navbar-doble__action navbar-doble__action--account" to={hrefs.login}>
              <svg className="navbar-doble__action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 1.5c-3.32 0-6 2.02-6 4.5V20h12v-2c0-2.48-2.68-4.5-6-4.5zm0 1.5c2.6 0 4.5 1.44 4.5 3v.5h-9V18c0-1.56 1.9-3 4.5-3z"
                  fill="currentColor"
                />
              </svg>
              <span className="navbar-doble__action-label">Iniciar sesión</span>
            </Link>
          )}

          {isAuthenticated && !isMasterAdmin && (
            <Link className="navbar-doble__action navbar-doble__action--purchases" to={hrefs.purchases}>
              <svg className="navbar-doble__action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M4 6h2l1.2 9.2A2 2 0 0 0 9.18 17H17.5a2 2 0 0 0 1.96-1.6L21 9H7.1M9.5 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm7.5 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
              <span className="navbar-doble__action-label">Mis compras</span>
            </Link>
          )}

          {isAdmin && (
            <Link className="navbar-doble__action navbar-doble__action--admin" to={hrefs.admin}>
              <svg className="navbar-doble__action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M12 3.5 5 6.2v5.1c0 4 2.9 7.7 7 8.7 4.1-1 7-4.7 7-8.7V6.2L12 3.5zM12 8a2.2 2.2 0 1 1 0 4.4A2.2 2.2 0 0 1 12 8z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
              <span className="navbar-doble__action-label">
                {isMasterAdmin ? "Panel de Master Administrador" : "Admin"}
              </span>
            </Link>
          )}

          {isMasterAdmin && (
            <Link className="navbar-doble__action navbar-doble__action--users" to={hrefs.adminUsers}>
              <svg className="navbar-doble__action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 1.5c-3.32 0-6 2.02-6 4.5V20h12v-3c0-2.48-2.68-4.5-6-4.5zM17 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 1.5c-1.1 0-2.1.25-2.9.7.55.6.9 1.4.9 2.3V20h6v-3c0-2.48-1.8-4.5-4-4.5z"
                  fill="currentColor"
                />
              </svg>
              <span className="navbar-doble__action-label">Usuarios</span>
            </Link>
          )}

          {isAuthenticated && (
            <button
              type="button"
              className="navbar-doble__action navbar-doble__action--button navbar-doble__action--logout"
              onClick={onLogout}
            >
              <svg className="navbar-doble__action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path
                  d="M14 3.5h3A2.5 2.5 0 0 1 19.5 6v12a2.5 2.5 0 0 1-2.5 2.5h-3M10.5 8.5 14 12l-3.5 3.5M14 12H3.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
              <span className="navbar-doble__action-label">Cerrar sesión</span>
            </button>
          )}

          {showThemeSwitch && (
            <div className="navbar-doble__actions-theme">
              <ThemeSwitch theme={theme} onToggleTheme={onToggleTheme} className="navbar-doble__theme-switch--bar" />
            </div>
          )}
        </div>
      </Container>
    </div>
  );
}
