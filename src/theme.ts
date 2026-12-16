import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
export type ThemePreference = Theme | "system";

export const themePreferences: ThemePreference[] = ["light", "dark", "system"];

const systemDarkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function subscribeToSystemTheme(onChange: () => void) {
	systemDarkQuery.addEventListener("change", onChange);
	return () => systemDarkQuery.removeEventListener("change", onChange);
}

const getSystemTheme = (): Theme => (systemDarkQuery.matches ? "dark" : "light");

/**
 * Resolves the preference to the theme that is actually shown, following the OS setting for "system".
 */
export function useTheme(preference: ThemePreference): Theme {
	const systemTheme = useSyncExternalStore(subscribeToSystemTheme, getSystemTheme);
	return preference === "system" ? systemTheme : preference;
}
