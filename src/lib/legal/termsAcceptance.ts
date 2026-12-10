/** Versão dos Termos registrada no aceite (data + versão no perfil). */
export const TERMS_VERSION = "2026-12-04";

const STORAGE_KEY = "whaile_pending_terms_acceptance";

export type PendingTermsAcceptance = {
  termsAcceptedAt: string;
  termsVersion: string;
  whatsappMessagesConsent: boolean;
  whatsappMessagesConsentAt: string | null;
  /** App + chat + WhatsApp language chosen after terms. */
  preferredLanguage: "pt" | "en";
};

export function stashPendingTermsAcceptance(
  whatsappMessagesConsent: boolean,
  preferredLanguage: "pt" | "en" = "pt",
): PendingTermsAcceptance {
  const now = new Date().toISOString();
  const payload: PendingTermsAcceptance = {
    termsAcceptedAt: now,
    termsVersion: TERMS_VERSION,
    whatsappMessagesConsent,
    whatsappMessagesConsentAt: whatsappMessagesConsent ? now : null,
    preferredLanguage: preferredLanguage === "en" ? "en" : "pt",
  };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // sessionStorage pode falhar em modo privado; o fluxo de conta segue.
  }
  return payload;
}

export function peekPendingTermsAcceptance(): PendingTermsAcceptance | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingTermsAcceptance;
    if (!parsed?.termsAcceptedAt || !parsed?.termsVersion) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function consumePendingTermsAcceptance(): PendingTermsAcceptance | null {
  const pending = peekPendingTermsAcceptance();
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return pending;
}

/** Campos de perfil para upsert após o aceite (Privy / onboarding). */
export function profileLegalFieldsFromAcceptance(acceptance: PendingTermsAcceptance | null) {
  if (!acceptance) return {};
  return {
    terms_accepted_at: acceptance.termsAcceptedAt,
    privacy_accepted_at: acceptance.termsAcceptedAt,
    terms_version: acceptance.termsVersion,
    whatsapp_messages_consent_at: acceptance.whatsappMessagesConsent
      ? acceptance.whatsappMessagesConsentAt
      : null,
    whatsapp_messages_opted_out_at: null as string | null,
    preferred_language: acceptance.preferredLanguage === "en" ? "en" : "pt",
  };
}
