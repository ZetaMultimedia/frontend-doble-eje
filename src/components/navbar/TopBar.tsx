import { Container } from "react-bootstrap";
import { Link } from "react-router-dom";
import type { NavHrefs } from "./AppNavbar";

interface TopBarProps {
  hrefs: NavHrefs;
  isAuthenticated: boolean;
  isMasterAdmin: boolean;
}

export function TopBar({ hrefs, isAuthenticated, isMasterAdmin }: TopBarProps) {
  return (
    <div className="navbar-doble__topbar">
      <Container className="navbar-doble__topbar-inner">
        <div className="navbar-doble__topbar-left">
          <Link className="navbar-doble__topbar-link" to={hrefs.customerService}>
            Atención al Cliente
          </Link>
          <span className="navbar-doble__topbar-divider" aria-hidden="true" />
          <span className="navbar-doble__topbar-item">
            <svg
              className="navbar-doble__icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zm0 1.5v.2l8 5.2 8-5.2v-.2H4zm16 2.6-7.46 4.85a1 1 0 0 1-1.08 0L4 10.1V17h16v-6.9z"
                fill="currentColor"
              />
            </svg>
            <span className="navbar-doble__topbar-text">Envíos a todo el país</span>
          </span>
        </div>

        <nav className="navbar-doble__topbar-right" aria-label="Accesos rápidos">
          <Link className="navbar-doble__topbar-link" to={isAuthenticated ? hrefs.account : hrefs.login}>
            {isAuthenticated ? "Mi Cuenta" : "Iniciar sesión"}
          </Link>
          <a className="navbar-doble__topbar-link" href={hrefs.favorites}>
            Favoritos
          </a>
          {!isMasterAdmin && (
            <a className="navbar-doble__topbar-link" href={hrefs.cart}>
              Mi Carrito
            </a>
          )}
        </nav>
      </Container>
    </div>
  );
}
