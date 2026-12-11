/**
 * Molde curto de carteira para WhatsApp (só números do snapshot).
 * Espelha o bloco WHATSAPP_CARTEIRA_MOLDE gerado em alfred-chat.
 */

export interface WhatsAppPortfolioLine {
  symbol: string;
  valueBrl: number;
  /** Variação 24h em %. Ausente = omitir %/(±R$). */
  change24hPct?: number | null;
  stable?: boolean;
}

const STABLES = new Set(["USDC", "USDT", "USDY", "syrupUSDC"]);

function brl(n: number): string {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function pct(c: number): string {
  const abs = Math.abs(c).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  if (c > 0) return `+${abs}%`;
  if (c < 0) return `−${abs}%`;
  return "0,0%";
}

function impactParen(valueBrl: number, changePct: number): string | null {
  if (!(valueBrl > 0) || !Number.isFinite(changePct) || changePct <= -99.9) return null;
  const impact = Math.abs((valueBrl * changePct) / (100 + changePct));
  if (!(impact >= 0.01)) return null;
  return changePct >= 0 ? `(+R$ ${brl(impact)})` : `(−R$ ${brl(impact)})`;
}

export function formatWhatsAppPortfolioReply(
  lines: WhatsAppPortfolioLine[],
  totalBrl: number,
): string {
  const body = lines
    .filter((l) => Number.isFinite(l.valueBrl) && l.valueBrl > 0.009)
    .map((l) => {
      const stable = l.stable ?? STABLES.has(l.symbol);
      if (stable) return `• *${l.symbol}* — R$ ${brl(l.valueBrl)}  ·  0,0%`;
      const c = l.change24hPct;
      if (c == null || !Number.isFinite(c)) return `• *${l.symbol}* — R$ ${brl(l.valueBrl)}`;
      const impact = impactParen(l.valueBrl, c);
      return impact
        ? `• *${l.symbol}* — R$ ${brl(l.valueBrl)}  ·  ${pct(c)}  ${impact}`
        : `• *${l.symbol}* — R$ ${brl(l.valueBrl)}  ·  ${pct(c)}`;
    });

  if (!body.length) {
    return "*Sua carteira*\n\n(sem saldos no snapshot)\n\nQuer detalhe de algum?";
  }

  return [
    "*Sua carteira*",
    "",
    ...body,
    "",
    `Total ≈ *R$ ${brl(totalBrl)}*`,
    "Quer detalhe de algum?",
  ].join("\n");
}
