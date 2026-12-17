import { describe, it, expect } from "vitest";
import { mergeSpeechResults } from "@/hooks/useAlfredVoiceInput";

const r = (transcript: string, isFinal = true) => ({ isFinal, 0: { transcript } });

describe("native dictation transcript", () => {
  it("joins final and interim pieces in order", () => {
    expect(mergeSpeechResults([r("quanto está"), r(" o bitcoin", false)])).toBe("quanto está o bitcoin");
  });

  it("keeps interim words when the device never marks them final (iPhone)", () => {
    expect(mergeSpeechResults([r("comprar cem reais de solana", false)])).toBe("comprar cem reais de solana");
  });

  it("does not repeat a phrase the device restates in every piece (Android)", () => {
    expect(mergeSpeechResults([r("quanto"), r("quanto está"), r("quanto está o dólar")])).toBe("quanto está o dólar");
  });

  it("is empty when nothing was heard", () => {
    expect(mergeSpeechResults([])).toBe("");
  });
});
