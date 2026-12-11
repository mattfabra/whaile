import { describe, expect, it } from "vitest";
import { formatWhatsAppPortfolioReply } from "@/lib/whatsapp/portfolioMessage";

describe("formatWhatsAppPortfolioReply", () => {
  it("formats coins with BRL, pct and impact", () => {
    const text = formatWhatsAppPortfolioReply(
      [
        { symbol: "BTC", valueBrl: 100_000, change24hPct: 5 },
        { symbol: "SOL", valueBrl: 12_400, change24hPct: -2.1 },
        { symbol: "USDC", valueBrl: 3_200, change24hPct: 0.01 },
      ],
      115_600,
    );
    expect(text).toContain("*Sua carteira*");
    expect(text).toMatch(/\• \*BTC\* — R\$ 100\.000/);
    expect(text).toMatch(/\+5,0%/);
    expect(text).toMatch(/\(\+R\$/);
    expect(text).toMatch(/−2,1%/);
    expect(text).toMatch(/• \*USDC\* — R\$ 3\.200/);
    expect(text).toContain("Total ≈ *R$ 115.600");
    expect(text).toContain("Quer detalhe de algum?");
  });

  it("omits empty lines and does not invent pct", () => {
    const text = formatWhatsAppPortfolioReply(
      [{ symbol: "BONK", valueBrl: 10, change24hPct: null }],
      10,
    );
    expect(text).toContain("*BONK*");
    expect(text).not.toMatch(/%/);
  });
});
