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

/** A language the person picked on this device before signing in, not yet saved to their account. */
const LOCALE_PENDING_KEY = "whaile.preferredLanguage.pending";

export function markPendingLocaleChoice(locale: AppLocale): void {
  try {
    localStorage.setItem(LOCALE_PENDING_KEY, locale);
  } catch {
    /* private mode */
  }
}

export function readPendingLocaleChoice(): AppLocale | null {
  try {
    const raw = localStorage.getItem(LOCALE_PENDING_KEY);
    return raw ? normalizeLocale(raw) : null;
  } catch {
    return null;
  }
}

export function clearPendingLocaleChoice(): void {
  try {
    localStorage.removeItem(LOCALE_PENDING_KEY);
  } catch {
    /* private mode */
  }
}

/**
 * Which language to show once the account profile is known. A choice made on
 * the sign-in screen wins over the account's saved (or default) language and
 * must then be saved to the account; otherwise the account's language holds.
 */
export function resolveLocaleForProfile(input: {
  profileLanguage?: string | null;
  stored?: AppLocale | null;
  pending?: AppLocale | null;
}): { locale: AppLocale; saveToProfile: boolean } {
  const fromProfile = input.profileLanguage ? normalizeLocale(input.profileLanguage) : null;
  if (input.pending) {
    return { locale: input.pending, saveToProfile: fromProfile !== input.pending };
  }
  return { locale: fromProfile || input.stored || DEFAULT_LOCALE, saveToProfile: false };
}
