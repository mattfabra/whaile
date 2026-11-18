import { describe, it, expect } from "vitest";
import { looksLikeFakeReceipt } from "./fakeReceiptGuard";

describe("looksLikeFakeReceipt", () => {
  it("detecta recibo falso de swap", () => {
    expect(looksLikeFakeReceipt("✅ Swap confirmado! Já aparece na sua carteira.")).toBe(true);
    expect(looksLikeFakeReceipt("Pronto, troca realizada com sucesso")).toBe(true);
    expect(looksLikeFakeReceipt("Executei o swap para você")).toBe(true);
  });
  it("não bloqueia respostas informativas", () => {
    expect(looksLikeFakeReceipt("O BTC subiu 2% hoje. Quer que eu prepare uma troca?")).toBe(false);
    expect(looksLikeFakeReceipt("Confira os dados e assine para confirmar.")).toBe(false);
  });
});
