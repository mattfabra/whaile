export type AppLocale = "pt" | "en";

export const DEFAULT_LOCALE: AppLocale = "pt";
export const LOCALE_STORAGE_KEY = "whaile.preferredLanguage";

export function normalizeLocale(value: unknown): AppLocale {
  const raw = String(value || "").trim().toLowerCase();
  if (raw === "en" || raw.startsWith("en-")) return "en";
  return "pt";
}

export function readStoredLocale(): AppLocale | null {
  try {
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY);
    return raw ? normalizeLocale(raw) : null;
  } catch {
    return null;
  }
}

export function writeStoredLocale(locale: AppLocale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    /* private mode */
  }
  try {
    document.documentElement.lang = locale === "en" ? "en" : "pt-BR";
  } catch {
    /* ignore */
  }
}
