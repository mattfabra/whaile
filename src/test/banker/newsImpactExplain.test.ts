import { describe, expect, it } from "vitest";
import { explainNewsForHoldingClient } from "@/lib/banker/newsImpactExplain";

describe("explainNewsForHoldingClient", () => {
  it("uses regulatory theme in plain language without wallet R$ amounts", () => {
    const text = explainNewsForHoldingClient({
      symbol: "SOL",
      title: "Solana cai após atraso regulatório nos EUA pela SEC",
      valueBrl: 500,
      lang: "pt",
    });
    expect(text).toMatch(/regras ou governo/i);
    expect(text).not.toMatch(/R\$/);
    expect(text).not.toMatch(/parte importante|só mudam na tela/i);
    expect(text).not.toMatch(/prêmio de risco|marcação a mercado|venues/i);
    expect(text).not.toMatch(/compre|venda/i);
  });

  it("falls back without pasting the English headline", () => {
    const title = "Equipe publica atualização técnica do roteador sem detalhes sensíveis";
    const text = explainNewsForHoldingClient({
      symbol: "JUP",
      title,
      valueBrl: 80,
      lang: "en",
    });
    expect(text).toMatch(/JUP/);
    expect(text).toMatch(/mentions|directly|coming hours/i);
    expect(text).not.toContain(title);
    expect(text).not.toMatch(/In plain words|“/);
    expect(text).not.toMatch(/R\$/);
  });
});
