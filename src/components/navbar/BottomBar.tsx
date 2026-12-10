import { Container, Nav } from "react-bootstrap";
import type { NavHrefs } from "./AppNavbar";

interface BottomBarProps {
  hrefs: NavHrefs;
}

export function BottomBar({ hrefs }: BottomBarProps) {
  const navItems = [
    { label: "INICIO", href: hrefs.home },
    { label: "PRODUCTOS", href: hrefs.products },
    { label: "MARCAS", href: hrefs.brands },
    { label: "CATEGORÍAS", href: hrefs.categories },
    { label: "OFERTAS", href: hrefs.offers },
    { label: "CONTACTO", href: hrefs.contact },
    { label: "NUEVOS INGRESOS", href: hrefs.newArrivals, highlighted: true },
  ] as const;

  return (
    <div className="navbar-doble__bottombar">
      <Container>
        <Nav className="navbar-doble__nav" aria-label="Navegación principal">
          {navItems.map((item) => (
            <Nav.Item key={item.label}>
              <Nav.Link
                className={`navbar-doble__nav-link${"highlighted" in item && item.highlighted ? " navbar-doble__nav-link--highlight" : ""}`}
                href={item.href}
              >
                {item.label}
              </Nav.Link>
            </Nav.Item>
          ))}
        </Nav>
      </Container>
    </div>
  );
}
