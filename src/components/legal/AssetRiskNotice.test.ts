import { describe, it, expect } from "vitest";
import { getAssetRiskKind } from "./AssetRiskNotice";

describe("aviso de risco xStocks/USDY", () => {
  it("identifica xStock", () => expect(getAssetRiskKind("AAPLx", "USDC")).toBe("xstock"));
  it("identifica USDY", () => expect(getAssetRiskKind("USDY")).toBe("usdy"));
  it("não exige aviso para cripto comum", () => expect(getAssetRiskKind("SOL", "USDC")).toBeNull());
});
