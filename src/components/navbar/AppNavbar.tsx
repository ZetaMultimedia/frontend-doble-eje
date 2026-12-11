import { useEffect, useState } from "react";
import { PATHS } from "@/router/paths";
import { useAuthStore } from "@/store/auth.store";
import { BottomBar } from "./BottomBar";
import { MainBar } from "./MainBar";
import { TopBar } from "./TopBar";
import "./AppNavbar.css";

const NAV_HREFS = {
  home: "#",
  customerService: "#",
  account: "#",
  login: PATHS.login,
  favorites: "#",
  cart: "#",
  products: "#",
  brands: "#",
  categories: "#",
  offers: "#",
  contact: "#",
  newArrivals: "#",
} as const;

export type NavHrefs = typeof NAV_HREFS;
export type Theme = "light" | "dark";

const THEME_KEY = "de-theme";

interface AppNavbarProps {
  cartCount?: number;
  onSearch?: (query: string) => void;
}

export function AppNavbar({ cartCount = 0, onSearch }: AppNavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === "light" ? "light" : "dark";
  });

  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const logout = useAuthStore((state) => state.logout);
  const isAuthenticated = status === "authenticated" && user !== null;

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
        onLogout={handleLogout}
      />
      <BottomBar
        hrefs={NAV_HREFS}
        isOpen={menuOpen}
        onNavigate={closeMenu}
        theme={theme}
        onToggleTheme={toggleTheme}
        isAuthenticated={isAuthenticated}
        onLogout={handleLogout}
      />
    </header>
  );
}
