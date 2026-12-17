export type Theme = "light" | "dark";
export type ThemePreference = Theme | "system";

export const themePreferences: ThemePreference[] = ["light", "dark", "system"];

const systemDarkQuery = window.matchMedia("(prefers-color-scheme: dark)");

export function onSystemThemeChange(onChange: () => void) {
	systemDarkQuery.addEventListener("change", onChange);
}

const getSystemTheme = (): Theme => (systemDarkQuery.matches ? "dark" : "light");

/**
 * Resolves the preference to the theme that is actually shown, following the OS setting for "system".
 */
export function resolveTheme(preference: ThemePreference): Theme {
	return preference === "system" ? getSystemTheme() : preference;
}
