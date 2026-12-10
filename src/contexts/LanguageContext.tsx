import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_LOCALE,
  normalizeLocale,
  readStoredLocale,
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

  useEffect(() => {
    const fromProfile = (profile as { preferred_language?: string } | null)?.preferred_language;
    const fromPrefs = (profile as { preferences?: { language?: string } } | null)?.preferences?.language;
    const next = normalizeLocale(fromProfile || fromPrefs || readStoredLocale() || DEFAULT_LOCALE);
    setLocaleState(next);
    writeStoredLocale(next);
  }, [profile]);

  // Keep <html lang> in sync whenever locale changes so a11y/i18n consumers re-read it.
  useEffect(() => {
    writeStoredLocale(locale);
  }, [locale]);

  const setLocale = useCallback(
    async (next: AppLocale) => {
      const locale = normalizeLocale(next);
      setLocaleState(locale);
      writeStoredLocale(locale);
      if (!user?.id) return;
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
