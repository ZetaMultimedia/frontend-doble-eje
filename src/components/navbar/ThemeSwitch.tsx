import type { Theme } from "./AppNavbar";

interface ThemeSwitchProps {
  theme: Theme;
  onToggleTheme: () => void;
  className?: string;
}

export function ThemeSwitch({ theme, onToggleTheme, className = "" }: ThemeSwitchProps) {
  const select = (next: Theme) => {
    if (theme !== next) onToggleTheme();
  };

  return (
    <div
      className={`navbar-doble__theme-switch${className ? ` ${className}` : ""}`}
      role="group"
      aria-label="Tema de la página"
    >
      <span
        className={`navbar-doble__theme-switch-thumb navbar-doble__theme-switch-thumb--${theme}`}
        aria-hidden="true"
      />
      <button
        type="button"
        className={`navbar-doble__theme-switch-option${theme === "light" ? " is-active" : ""}`}
        aria-pressed={theme === "light"}
        aria-label="Tema claro"
        onClick={() => select("light")}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="4" fill="currentColor" />
          <path
            d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </button>
      <button
        type="button"
        className={`navbar-doble__theme-switch-option${theme === "dark" ? " is-active" : ""}`}
        aria-pressed={theme === "dark"}
        aria-label="Tema oscuro"
        onClick={() => select("dark")}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" fill="currentColor" />
        </svg>
      </button>
    </div>
  );
}