import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PATHS } from "@/router/paths";
import { ADMIN_ROLES, useAuthStore } from "@/store/auth.store";
import { selectCartCount, useCartStore } from "@/store/cart.store";
import { BottomBar } from "./BottomBar";
import { MainBar } from "./MainBar";
import { TopBar } from "./TopBar";
import "./AppNavbar.css";

const NAV_HREFS = {
  home: PATHS.home,
  catalog: PATHS.catalog,
  about: PATHS.about,
  contact: PATHS.contact,
  customerService: "#",
  account: "#",
  login: PATHS.login,
  purchases: PATHS.purchases,
  admin: PATHS.admin,
  favorites: "#",
  cart: "#",
} as const;

export type NavHrefs = typeof NAV_HREFS;
export type Theme = "light" | "dark";

const THEME_KEY = "de-theme";

interface AppNavbarProps {
  onSearch?: (query: string) => void;
}

export function AppNavbar({ onSearch }: AppNavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === "light" ? "light" : "dark";
  });

  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const logout = useAuthStore((state) => state.logout);
  const isAuthenticated = status === "authenticated" && user !== null;
  const isAdmin = user !== null && ADMIN_ROLES.includes(user.role);

  const cartCount = useCartStore(selectCartCount);
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const toggleTheme = () => setTheme((current) => (current === "dark" ? "light" : "dark"));
  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    closeMenu();
    await logout();
    navigate(PATHS.home);
  };

  return (
    <header className="navbar-doble">
      <TopBar hrefs={NAV_HREFS} isAuthenticated={isAuthenticated} />
      <MainBar
        cartCount={cartCount}
        onSearch={onSearch}
        hrefs={NAV_HREFS}
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((open) => !open)}
        theme={theme}
        onToggleTheme={toggleTheme}
        isAuthenticated={isAuthenticated}
        isAdmin={isAdmin}
        onLogout={handleLogout}
      />
      <BottomBar
        hrefs={NAV_HREFS}
        isOpen={menuOpen}
        onNavigate={closeMenu}
        theme={theme}
        onToggleTheme={toggleTheme}
        isAuthenticated={isAuthenticated}
        isAdmin={isAdmin}
        onLogout={handleLogout}
      />
    </header>
  );
}
