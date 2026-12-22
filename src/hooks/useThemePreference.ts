import { useEffect, useState } from "react";
import { migrateStorageKey, readStorage, STORAGE_KEYS, writeStorage } from "@/utils/storage";

export type Theme = "light" | "dark";

const isTheme = (value: unknown): value is Theme => value === "light" || value === "dark";

export function useThemePreference() {
	const [theme, setTheme] = useState<Theme>(() => {
		migrateStorageKey("local", "de-theme", STORAGE_KEYS.theme);
		return readStorage("local", STORAGE_KEYS.theme, "dark", isTheme);
	});

	useEffect(() => {
		document.documentElement.setAttribute("data-bs-theme", theme);
		writeStorage("local", STORAGE_KEYS.theme, theme);
	}, [theme]);

	return {
		theme,
		toggleTheme: () => setTheme((current) => (current === "dark" ? "light" : "dark")),
	};
}
