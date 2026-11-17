import { describe, expect, it } from "vitest";
import { assertBudget, assertPermissions, sumDecimal } from "../../../supabase/functions/exchange-accounts/rules";
import { parseExchangeIntent } from "@/services/exchanges/exchangeIntent";

describe("exchange safety", () => {
  it("requires Coinbase View/Trade and rejects transfer or unknown permissions", () => {
    expect(() => assertPermissions("coinbase", { can_view: true, can_trade: true, can_transfer: false })).not.toThrow();
    expect(() => assertPermissions("coinbase", { can_view: true, can_trade: true, can_transfer: true })).toThrow();
    expect(() => assertPermissions("coinbase", { can_view: true, can_trade: true })).toThrow();
  });
  const safeBinance = { enableReading: true, enableSpotAndMarginTrading: true, enableWithdrawals: false, enableInternalTransfer: false, permitsUniversalTransfer: false, enableMargin: false, enableFutures: false };
  it.each(["enableWithdrawals", "enableInternalTransfer", "permitsUniversalTransfer", "enableMargin", "enableFutures"])("rejects Binance %s", flag => {
    expect(() => assertPermissions("binance", safeBinance)).not.toThrow();
    expect(() => assertPermissions("binance", { ...safeBinance, [flag]: true })).toThrow();
    const incomplete = { ...safeBinance } as Record<string, unknown>;
    delete incomplete[flag];
    expect(() => assertPermissions("binance", incomplete)).toThrow();
  });
  it("does not round budget or balances upward", () => {
    expect(sumDecimal(["0.1", "0.2"])).toBe("0.300000000000000000");
    expect(() => assertBudget("20", "19.999999999")).toThrow("Saldo insuficiente");
    expect(() => assertBudget("20.01", "100", "0.1")).toThrow("incremento");
    expect(() => assertBudget("0", "100")).toThrow();
  });
  it("leaves existing Solana operations unchanged", () => {
    expect(parseExchangeIntent("Troque 20 USDC por SOL")).toBeNull();
    expect(parseExchangeIntent("Emprestar USDC no Kamino")).toBeNull();
  });
  it("requires explicit provider, asset and amount, never all-balance guesses", () => {
    expect(parseExchangeIntent("compre BTC com 20 USDC na Coinbase")).toEqual({ kind: "buy", provider: "coinbase", asset: "BTC", quote: "USDC", amount: "20" });
    expect(parseExchangeIntent("compre BTC com meu saldo da Coinbase")).toEqual({ kind: "clarify" });
    expect(parseExchangeIntent("transfira meu saldo da Binance")).toEqual({ kind: "clarify" });
  });
});