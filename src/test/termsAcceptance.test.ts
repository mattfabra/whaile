import { describe, it, expect, beforeEach } from "vitest";
import {
  TERMS_VERSION,
  stashPendingTermsAcceptance,
  consumePendingTermsAcceptance,
  peekPendingTermsAcceptance,
  profileLegalFieldsFromAcceptance,
} from "@/lib/legal/termsAcceptance";

describe("termsAcceptance", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("guarda aceite com versão e consentimento WhatsApp", () => {
    const pending = stashPendingTermsAcceptance(true);
    expect(pending.termsVersion).toBe(TERMS_VERSION);
    expect(pending.whatsappMessagesConsent).toBe(true);
    expect(pending.whatsappMessagesConsentAt).toBeTruthy();
    expect(peekPendingTermsAcceptance()?.termsVersion).toBe(TERMS_VERSION);
  });

  it("sem WhatsApp, consent_at fica null nos campos de perfil", () => {
    stashPendingTermsAcceptance(false);
    const fields = profileLegalFieldsFromAcceptance(consumePendingTermsAcceptance());
    expect(fields.terms_version).toBe(TERMS_VERSION);
    expect(fields.terms_accepted_at).toBeTruthy();
    expect(fields.whatsapp_messages_consent_at).toBeNull();
    expect(consumePendingTermsAcceptance()).toBeNull();
  });
});
