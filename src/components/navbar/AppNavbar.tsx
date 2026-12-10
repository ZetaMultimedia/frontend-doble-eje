import { BottomBar } from "./BottomBar";
import { MainBar } from "./MainBar";
import { TopBar } from "./TopBar";
import "./AppNavbar.css";

const NAV_HREFS = {
  home: "#",
  customerService: "#",
  account: "#",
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

interface AppNavbarProps {
  cartCount?: number;
  onSearch?: (query: string) => void;
}

export function AppNavbar({ cartCount = 0, onSearch }: AppNavbarProps) {
  return (
    <header className="navbar-doble">
      <TopBar hrefs={NAV_HREFS} />
      <MainBar cartCount={cartCount} onSearch={onSearch} hrefs={NAV_HREFS} />
      <BottomBar hrefs={NAV_HREFS} />
    </header>
  );
}
