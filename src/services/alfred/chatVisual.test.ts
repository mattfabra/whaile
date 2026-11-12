import { describe, it, expect } from "vitest";
import { detectChatVisual } from "./marketFocus";

describe("cards visuais do chat", () => {
  it("comparação de dois ativos", () =>
    expect(detectChatVisual("compare SOL e BTC", "SOL e BTC...")).toEqual({ kind: "compare", symbols: ["SOL", "BTC"] }));
  it("termômetro macro", () => expect(detectChatVisual("como está o medo e ganância?", "ok")?.kind).toBe("macro"));
  it("grid de APYs", () => expect(detectChatVisual("quanto rende a renda real?", "ok")?.kind).toBe("apy"));
  it("nunca em operação", () => expect(detectChatVisual("compare SOL e BTC", "preparei a operação, confirme")).toBeNull());
});
