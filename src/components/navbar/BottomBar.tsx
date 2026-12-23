import { useEffect, useRef } from "react";
import { Container, Nav } from "react-bootstrap";
import { Link, NavLink } from "react-router-dom";
import logoDark from "@/assets/brand/logo-dark.svg";
import logoLight from "@/assets/brand/logo-light.svg";
import type { NavHrefs, Theme } from "./AppNavbar";
import { ThemeSwitch } from "./ThemeSwitch";

interface BottomBarProps {
  hrefs: NavHrefs;
  isOpen: boolean;
  unreadNotifications?: number;
  onNavigate: () => void;
  theme: Theme;
  onToggleTheme: () => void;
  showThemeSwitch?: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isMasterAdmin: boolean;
  onLogout: () => void;
}

export function BottomBar({
  hrefs,
  isOpen,
  unreadNotifications = 0,
  onNavigate,
  theme,
  onToggleTheme,
  showThemeSwitch = true,
  isAuthenticated,
  isAdmin,
  isMasterAdmin,
  onLogout,
}: BottomBarProps) {
  const navItems = [
    { label: "INICIO", to: hrefs.home },
    { label: "CATÁLOGO", to: hrefs.catalog },
    { label: "ARMAR KIT", to: hrefs.kit },
    { label: "NOSOTROS", to: hrefs.about },
    { label: "CONTACTO", to: hrefs.contact },
  ] as const;

  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const logoSrc = theme === "dark" ? logoLight : logoDark;

  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement;
    closeButtonRef.current?.focus();
    return () => {
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [isOpen]);

  return (
    <div className={`navbar-doble__bottombar${isOpen ? " is-open" : ""}`}>
      <button
        type="button"
        className="navbar-doble__menu-backdrop"
        aria-label="Cerrar menú"
        onClick={onNavigate}
        tabIndex={isOpen ? 0 : -1}
      />
      <Container className="navbar-doble__bottombar-inner">
        <div
          id="navbar-doble-nav"
          className={`navbar-doble__drawer${isOpen ? " is-open" : ""}`}
          aria-label="Menú principal"
          role={isOpen ? "dialog" : undefined}
          aria-modal={isOpen ? true : undefined}
        >
          <div className="navbar-doble__drawer-header">
            <Link className="navbar-doble__drawer-brand" to={hrefs.home} onClick={onNavigate} aria-label="Ir al inicio">
              <img className="navbar-doble__drawer-logo" src={logoSrc} alt="" />
              <span className="navbar-doble__brand-name">
                <span className="navbar-doble__brand-title">DOBLE EJE</span>
                <span className="navbar-doble__brand-subtitle">TOOLS</span>
              </span>
            </Link>
            <button
              ref={closeButtonRef}
              type="button"
              className="navbar-doble__drawer-close"
              aria-label="Cerrar menú"
              onClick={onNavigate}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <div className="navbar-doble__drawer-quick">
            {showThemeSwitch && (
              <div className="navbar-doble__drawer-row">
                <span className="navbar-doble__drawer-row-label">
                  <svg className="navbar-doble__drawer-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    {theme === "dark" ? (
                      <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" fill="currentColor" />
                    ) : (
                      <circle cx="12" cy="12" r="4" fill="currentColor" />
                    )}
                  </svg>
                  Apariencia
                </span>
                <ThemeSwitch theme={theme} onToggleTheme={onToggleTheme} />
              </div>
            )}
            {isAuthenticated ? (
              <Link className="navbar-doble__drawer-action" to={hrefs.account} onClick={onNavigate}>
                <svg className="navbar-doble__drawer-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 1.5c-3.32 0-6 2.02-6 4.5V20h12v-2c0-2.48-2.68-4.5-6-4.5zm0 1.5c2.6 0 4.5 1.44 4.5 3v.5h-9V18c0-1.56 1.9-3 4.5-3z" fill="currentColor" />
                </svg>
                <span>Mi Cuenta</span>
              </Link>
            ) : (
              <Link className="navbar-doble__drawer-action" to={hrefs.login} onClick={onNavigate}>
                <svg className="navbar-doble__drawer-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 1.5c-3.32 0-6 2.02-6 4.5V20h12v-2c0-2.48-2.68-4.5-6-4.5zm0 1.5c2.6 0 4.5 1.44 4.5 3v.5h-9V18c0-1.56 1.9-3 4.5-3z" fill="currentColor" />
                </svg>
                <span>Iniciar sesión</span>
              </Link>
            )}
            {isAuthenticated && (
              <Link className="navbar-doble__drawer-action" to={hrefs.notifications} onClick={onNavigate}>
                <svg className="navbar-doble__drawer-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Notificaciones{unreadNotifications > 0 ? ` (${unreadNotifications})` : ""}</span>
              </Link>
            )}
            {isAuthenticated && !isMasterAdmin && (
              <Link className="navbar-doble__drawer-action" to={hrefs.purchases} onClick={onNavigate}>
                <svg className="navbar-doble__drawer-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path
                    d="M4 6h2l1.2 9.2A2 2 0 0 0 9.18 17H17.5a2 2 0 0 0 1.96-1.6L21 9H7.1M9.5 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm7.5 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </svg>
                <span>Mis compras</span>
              </Link>
            )}
            {isAdmin && (
              <Link className="navbar-doble__drawer-action" to={hrefs.admin} onClick={onNavigate}>
                <svg className="navbar-doble__drawer-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path
                    d="M12 3.5 5 6.2v5.1c0 4 2.9 7.7 7 8.7 4.1-1 7-4.7 7-8.7V6.2L12 3.5zM12 8a2.2 2.2 0 1 1 0 4.4A2.2 2.2 0 0 1 12 8z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </svg>
                <span>{isMasterAdmin ? "Panel de Master Administrador" : "Panel admin"}</span>
              </Link>
            )}
            {isMasterAdmin && (
              <Link className="navbar-doble__drawer-action" to={hrefs.adminUsers} onClick={onNavigate}>
                <svg className="navbar-doble__drawer-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path
                    d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 1.5c-3.32 0-6 2.02-6 4.5V20h12v-3c0-2.48-2.68-4.5-6-4.5zM17 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 1.5c-1.1 0-2.1.25-2.9.7.55.6.9 1.4.9 2.3V20h6v-3c0-2.48-1.8-4.5-4-4.5z"
                    fill="currentColor"
                  />
                </svg>
                <span>Usuarios</span>
              </Link>
            )}
            <Link className="navbar-doble__drawer-action" to={hrefs.favorites} onClick={onNavigate}>
              <svg className="navbar-doble__drawer-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M12 20.3 4.65 13A5.2 5.2 0 0 1 12 5.64 5.2 5.2 0 0 1 19.35 13L12 20.3zm0-2.12 6.3-6.25a3.7 3.7 0 1 0-5.23-5.23L12 7.77 10.93 6.7A3.7 3.7 0 1 0 5.7 11.93L12 18.18z" fill="currentColor" />
              </svg>
              <span>Favoritos</span>
            </Link>
            {isAuthenticated && (
              <button type="button" className="navbar-doble__drawer-action" onClick={onLogout}>
                <svg className="navbar-doble__drawer-action-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path
                    d="M14 3.5h3A2.5 2.5 0 0 1 19.5 6v12a2.5 2.5 0 0 1-2.5 2.5h-3M10.5 8.5 14 12l-3.5 3.5M14 12H3.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </svg>
                <span>Cerrar sesión</span>
              </button>
            )}
          </div>

          <Nav className="navbar-doble__nav" aria-label="Navegación principal">
            {navItems.map((item) => (
              <Nav.Item key={item.to}>
                <Nav.Link
                  as={NavLink}
                  to={item.to}
                  className="navbar-doble__nav-link"
                  onClick={onNavigate}
                >
                  {item.label}
                </Nav.Link>
              </Nav.Item>
            ))}
          </Nav>
        </div>
      </Container>
    </div>
  );
}
