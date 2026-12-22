import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PATHS, catalogSearchPath } from "@/router/paths";
import { ADMIN_ROLES, useAuthStore } from "@/store/auth.store";
import { selectCartCount, useCartStore } from "@/store/cart.store";
import { migrateStorageKey, readStorage, STORAGE_KEYS, writeStorage } from "@/utils/storage";
import { useMyNotifications } from "@/api/hooks/useNotifications";
import { BottomBar } from "./BottomBar";
import { MainBar } from "./MainBar";
import { TopBar } from "./TopBar";
import "./AppNavbar.css";

const NAV_HREFS = {
  home: PATHS.home,
  catalog: PATHS.catalog,
  kit: PATHS.kit,
  about: PATHS.about,
  contact: PATHS.contact,
  customerService: PATHS.contact,
  account: PATHS.purchases,
  login: PATHS.login,
  purchases: PATHS.purchases,
  notifications: PATHS.notifications,
  admin: PATHS.admin,
  adminUsers: PATHS.adminUsers,
  favorites: "#",
  cart: PATHS.cart,
} as const;

export type NavHrefs = typeof NAV_HREFS;
export type Theme = "light" | "dark";

const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";

export function AppNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    migrateStorageKey("local", "de-theme", STORAGE_KEYS.theme);
    return readStorage("local", STORAGE_KEYS.theme, "dark", isTheme);
  });

  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const logout = useAuthStore((state) => state.logout);
  const isAuthenticated = status === "authenticated" && user !== null;
  const isAdmin = user !== null && ADMIN_ROLES.includes(user.role);
  const isMasterAdmin = user?.role === "MASTER_ADMIN";

  const cartCount = useCartStore(selectCartCount);
  const notifications = useMyNotifications(1, 1);
  const unreadNotifications = notifications.data?.unread ?? 0;
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.setAttribute("data-bs-theme", theme);
    writeStorage("local", STORAGE_KEYS.theme, theme);
  }, [theme]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const toggleTheme = () => setTheme((current) => (current === "dark" ? "light" : "dark"));
  const closeMenu = () => setMenuOpen(false);

  const handleSearch = (query: string) => {
    const trimmed = query.trim();
    navigate(trimmed ? catalogSearchPath(trimmed) : PATHS.catalog);
  };

  const handleLogout = async () => {
    if (!window.confirm("¿Querés cerrar sesión?")) return;
    closeMenu();
    await logout();
    navigate(PATHS.home);
  };

  return (
    <header className="navbar-doble">
      <TopBar
        hrefs={NAV_HREFS}
        isAuthenticated={isAuthenticated}
        isMasterAdmin={isMasterAdmin}
      />
      <MainBar
        cartCount={cartCount}
        unreadNotifications={unreadNotifications}
        onSearch={handleSearch}
        hrefs={NAV_HREFS}
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((open) => !open)}
        theme={theme}
        onToggleTheme={toggleTheme}
        isAuthenticated={isAuthenticated}
        isAdmin={isAdmin}
        isMasterAdmin={isMasterAdmin}
        onLogout={handleLogout}
      />
      <BottomBar
        hrefs={NAV_HREFS}
        unreadNotifications={unreadNotifications}
        isOpen={menuOpen}
        onNavigate={closeMenu}
        theme={theme}
        onToggleTheme={toggleTheme}
        isAuthenticated={isAuthenticated}
        isAdmin={isAdmin}
        isMasterAdmin={isMasterAdmin}
        onLogout={handleLogout}
      />
    </header>
  );
}
