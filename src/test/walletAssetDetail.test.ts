import { describe, it, expect, beforeEach } from "vitest";
import { writeReferenceLedger } from "@/services/alfred/portfolioReference";
import { reliableSwapCost } from "@/components/wallet/WalletAssetDetailSheet";

describe("reliableSwapCost", () => {
  const wallet = "DetailWallet111";

  beforeEach(() => {
    localStorage.clear();
  });

  it("oculta custo de observação (depósito externo)", () => {
    writeReferenceLedger(wallet, {
      startedAt: new Date().toISOString(),
      processed: [],
      lots: {
        mintA: { amount: 10, costBrl: 100, observedAt: new Date().toISOString(), reference: true },
      },
    });
    expect(reliableSwapCost(wallet, "mintA")).toBeNull();
  });

  it("mostra custo só de swap registrado na whaile", () => {
    writeReferenceLedger(wallet, {
      startedAt: new Date().toISOString(),
      processed: ["sig"],
      lots: {
        mintB: { amount: 2, costBrl: 50, observedAt: new Date().toISOString(), reference: false },
      },
    });
    expect(reliableSwapCost(wallet, "mintB")?.costBrl).toBe(50);
    expect(reliableSwapCost(wallet, "other", ["mintB"])?.costBrl).toBe(50);
  });
});
