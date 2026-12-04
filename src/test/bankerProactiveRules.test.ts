import { describe, it, expect } from "vitest";
import {
  dedupeBankerProfilesByPhone,
  filterFreshBankerTopics,
  isBankerStopCommand,
  withinBankerQuietHours,
} from "@/lib/whatsapp/bankerProactiveRules";

describe("bankerProactiveRules", () => {
  it("bloqueia madrugada em horário de Brasília", () => {
    expect(withinBankerQuietHours(7)).toBe(true);
    expect(withinBankerQuietHours(8)).toBe(false);
    expect(withinBankerQuietHours(20)).toBe(false);
    expect(withinBankerQuietHours(21)).toBe(true);
  });

  it("reconhece comando parar", () => {
    expect(isBankerStopCommand("parar")).toBe(true);
    expect(isBankerStopCommand("  PARAR  ")).toBe(true);
    expect(isBankerStopCommand("não quero mais avisos")).toBe(true);
    expect(isBankerStopCommand("quanto está o bitcoin")).toBe(false);
  });

  it("manda no máximo um perfil por número de WhatsApp", () => {
    const rows = dedupeBankerProfilesByPhone([
      { user_id: "a", whatsapp_number: "55 11 94576-0000", wallet_address: null, whatsapp_messages_consent_at: null },
      { user_id: "b", whatsapp_number: "5511945760000", wallet_address: "Wallet1", whatsapp_messages_consent_at: "2026-01-01" },
      { user_id: "c", whatsapp_number: "5511945760000", wallet_address: null, whatsapp_messages_consent_at: "2026-01-02" },
      { user_id: "d", whatsapp_number: "5511999999999", wallet_address: "W2", whatsapp_messages_consent_at: null },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.user_id === "b")).toBeTruthy();
    expect(rows.find((r) => r.user_id === "d")).toBeTruthy();
  });

  it("evita repetir tópico recente, com fallback se todos já saíram", () => {
    expect(filterFreshBankerTopics(["education", "usdbrl"], ["usdbrl"])).toEqual(["education"]);
    expect(filterFreshBankerTopics(["education"], ["education"])).toEqual(["education"]);
  });
});
