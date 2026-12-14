import { describe, expect, it } from "vitest";
import { explainNewsForHoldingClient } from "@/lib/banker/newsImpactExplain";

describe("explainNewsForHoldingClient", () => {
  it("uses regulatory theme in plain language without inventing R$ amounts", () => {
    const text = explainNewsForHoldingClient({
      symbol: "SOL",
      title: "Solana cai após atraso regulatório nos EUA pela SEC",
      valueBrl: 500,
      lang: "pt",
    });
    expect(text).toMatch(/regras ou governo/i);
    expect(text).toMatch(/R\$ 500/);
    expect(text).not.toMatch(/prêmio de risco|marcação a mercado|venues/i);
    expect(text).not.toMatch(/compre|venda/i);
  });

  it("falls back to paraphrase when no theme matches", () => {
    const text = explainNewsForHoldingClient({
      symbol: "JUP",
      title: "Equipe publica atualização técnica do roteador sem detalhes sensíveis",
      valueBrl: 80,
      lang: "en",
    });
    expect(text).toMatch(/JUP/);
    expect(text).toMatch(/R\$ 80/);
  });
});
