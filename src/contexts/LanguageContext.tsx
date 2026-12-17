import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_LOCALE,
  clearPendingLocaleChoice,
  markPendingLocaleChoice,
  normalizeLocale,
  readPendingLocaleChoice,
  readStoredLocale,
  resolveLocaleForProfile,
  writeStoredLocale,
  type AppLocale,
} from "@/lib/i18n/locale";
import { translate, type MessageKey } from "@/lib/i18n/messages";

type LanguageContextValue = {
  locale: AppLocale;
  setLocale: (locale: AppLocale) => Promise<void>;
  t: (key: MessageKey) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { user, profile, refreshProfile } = useAuth();
  const [locale, setLocaleState] = useState<AppLocale>(() => readStoredLocale() || DEFAULT_LOCALE);

  // refreshProfile is a new function on every render; keep it out of effect deps.
  const refreshProfileRef = useRef(refreshProfile);
  refreshProfileRef.current = refreshProfile;

  useEffect(() => {
    const fromProfile = (profile as { preferred_language?: string } | null)?.preferred_language;
    const fromPrefs = (profile as { preferences?: { language?: string } } | null)?.preferences?.language;
    // Without a loaded profile there is nothing to reconcile: keep this device's language.
    if (!profile || !user?.id) {
      const next = readPendingLocaleChoice() || readStoredLocale() || DEFAULT_LOCALE;
      setLocaleState(next);
      writeStoredLocale(next);
      return;
    }
    const { locale: next, saveToProfile } = resolveLocaleForProfile({
      profileLanguage: fromProfile || fromPrefs,
      stored: readStoredLocale(),
      pending: readPendingLocaleChoice(),
    });
    setLocaleState(next);
    writeStoredLocale(next);
    if (!saveToProfile) {
      clearPendingLocaleChoice();
      return;
    }
    // The language picked on the sign-in screen becomes the account's language.
    const prefs = ((profile as { preferences?: Record<string, unknown> }).preferences || {}) as Record<string, unknown>;
    let cancelled = false;
    void supabase
      .from("profiles")
      .update({
        preferred_language: next,
        preferences: { ...prefs, language: next },
        updated_at: new Date().toISOString(),
      } as any)
      .eq("user_id", user.id)
      .then(({ error }) => {
        if (cancelled || error) return;
        clearPendingLocaleChoice();
        void refreshProfileRef.current(user.id);
      });
    return () => {
      cancelled = true;
    };
  }, [profile, user?.id]);

  // Keep <html lang> in sync whenever locale changes so a11y/i18n consumers re-read it.
  useEffect(() => {
    writeStoredLocale(locale);
  }, [locale]);

  const setLocale = useCallback(
    async (next: AppLocale) => {
      const locale = normalizeLocale(next);
      setLocaleState(locale);
      writeStoredLocale(locale);
      if (!user?.id) {
        // Chosen before sign-in: keep it through login and save it to the account then.
        markPendingLocaleChoice(locale);
        return;
      }
      clearPendingLocaleChoice();
      const prefs = ((profile as { preferences?: Record<string, unknown> } | null)?.preferences || {}) as Record<
        string,
        unknown
      >;
      await supabase
        .from("profiles")
        .update({
          preferred_language: locale,
          preferences: { ...prefs, language: locale },
          updated_at: new Date().toISOString(),
        } as any)
        .eq("user_id", user.id);
      await refreshProfile(user.id);
    },
    [user?.id, profile, refreshProfile],
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      setLocale,
      t: (key) => translate(locale, key),
    }),
    [locale, setLocale],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      locale: DEFAULT_LOCALE,
      setLocale: async () => {},
      t: (key: MessageKey) => translate(DEFAULT_LOCALE, key),
    };
  }
  return ctx;
}
