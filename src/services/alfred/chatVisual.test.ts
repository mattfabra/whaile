import { describe, it, expect } from "vitest";
import { detectChatVisual } from "./marketFocus";

describe("cards visuais do chat", () => {
  it("comparação de dois ativos", () =>
    expect(detectChatVisual("compare SOL e BTC", "SOL e BTC...")).toEqual({ kind: "compare", symbols: ["SOL", "BTC"] }));
  it("termômetro macro", () => expect(detectChatVisual("como está o medo e ganância?", "ok")?.kind).toBe("macro"));
  it("grid de APYs", () => expect(detectChatVisual("quanto rende a renda real?", "ok")?.kind).toBe("apy"));
  it("nunca em operação", () => expect(detectChatVisual("compare SOL e BTC", "preparei a operação, confirme")).toBeNull());
  it("cesta temática com intenção explícita", () => {
    const v = detectChatVisual("quero montar uma carteira bullish em IA e chips", "Separei o que a Whaile negocia.");
    expect(v?.kind).toBe("theme_basket");
    if (v?.kind === "theme_basket") expect(v.theme.id).toBe("ai-chips-tesla");
  });
  it("não abre cesta só por citar Tesla", () => {
    expect(detectChatVisual("como está a Tesla?", "TSLAx subiu.")?.kind).not.toBe("theme_basket");
  });
});
