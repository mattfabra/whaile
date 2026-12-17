import { describe, expect, it } from "vitest";
import { displayAssetText, displayAssetTicker } from "@/lib/assetDisplay";
import { isWhaileAsset, whaileSwapSymbol } from "@/config/whaileAssets";

describe("stock names use the original ticker", () => {
  it("shows NVDA instead of NVDAx", () => {
    expect(displayAssetTicker("NVDAx")).toBe("NVDA");
    expect(displayAssetText("Comprar NVDAx e BRK.Bx com USDC, 30% em Vx.")).toBe("Comprar NVDA e BRK.B com USDC, 30% em V.");
  });
  it("leaves crypto and unrelated words alone", () => {
    expect(displayAssetTicker("AVAX")).toBe("AVAX");
    expect(displayAssetText("AVAX, Max e mint XsVxAbc")).toBe("AVAX, Max e mint XsVxAbc");
  });
});

describe("research only lists whaile assets", () => {
  it("keeps whaile stocks and crypto, drops the rest", () => {
    expect(isWhaileAsset("NVDAx")).toBe(true);
    expect(isWhaileAsset("SOL")).toBe(true);
    expect(isWhaileAsset("DOGE")).toBe(false);
    expect(isWhaileAsset("ADA")).toBe(false);
  });
  it("opens the swap with the token the swap knows", () => {
    expect(whaileSwapSymbol("NEAR")).toBe("wNEAR");
    expect(whaileSwapSymbol("nvdax")).toBe("NVDAx");
  });
});
