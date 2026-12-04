import { describe, it, expect } from "vitest";
import { isBankerStopCommand, withinBankerQuietHours } from "@/lib/whatsapp/bankerProactiveRules";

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
});
