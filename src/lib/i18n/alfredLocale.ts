import { DEFAULT_LOCALE, readStoredLocale, type AppLocale } from "./locale";
import { translate, type MessageKey } from "./messages";

/** Active UI locale for Alfred hooks/services outside React. */
export function alfredLocale(): AppLocale {
  return readStoredLocale() || DEFAULT_LOCALE;
}

/**
 * User-facing Alfred copy: keep PT identical; EN when preferred language is en.
 * Prefer message keys via `translate(alfredLocale(), key)` when the string is in messages.ts.
 */
export function alfredCopy(pt: string, en: string, locale: AppLocale = alfredLocale()): string {
  return locale === "en" ? en : pt;
}

/** Format `{0}`, `{1}`, … placeholders after picking the locale string. */
export function alfredFmt(
  pt: string,
  en: string,
  vars: Array<string | number> = [],
  locale: AppLocale = alfredLocale(),
): string {
  let s = alfredCopy(pt, en, locale);
  vars.forEach((v, i) => {
    s = s.split(`{${i}}`).join(String(v));
  });
  return s;
}

/** `translate(readStoredLocale())` for registered message keys. */
export function alfredT(key: MessageKey, locale: AppLocale = alfredLocale()): string {
  return translate(locale, key);
}

export function alfredTF(
  key: MessageKey,
  vars: Array<string | number> = [],
  locale: AppLocale = alfredLocale(),
): string {
  let s = translate(locale, key);
  vars.forEach((v, i) => {
    s = s.split(`{${i}}`).join(String(v));
  });
  return s;
}
