/**
 * Client-safe news×holding explain (no LLM).
 * Mirrors the theme templates used server-side when Haiku is unavailable.
 * Never invents prices — only uses the provided valueBrl / change24hPct.
 */

function brl(n: number): string {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function sizeLabel(valueBrl: number, lang: "pt" | "en"): string {
  if (valueBrl >= 500) return lang === "en" ? "meaningful" : "relevante";
  if (valueBrl >= 100) return lang === "en" ? "noticeable" : "perceptível";
  return lang === "en" ? "small but real" : "modesta, mas real";
}

type Theme = {
  re: RegExp;
  pt: (sym: string, valueBrl: number, size: string) => string;
  en: (sym: string, valueBrl: number, size: string) => string;
};

const THEMES: Theme[] = [
  {
    re: /\b(hack|exploit|breach|drain|vulnerab|security incident|ataque|invas[aã]o)\b/i,
    pt: (sym, valueBrl) =>
      `A matéria fala de risco de segurança. Para quem segura ${sym}, isso costuma pressionar preço no curto prazo — sua fatia (~R$ ${brl(valueBrl)}) sente na marcação a mercado, não porque a Whaile “venda sozinha”.`,
    en: (sym, valueBrl) =>
      `The story is about a security risk. For ${sym} holders that often hits price short-term — your slice (~R$ ${brl(valueBrl)}) marks to market; nothing sells itself on Whaile.`,
  },
  {
    re: /\b(sec|cftc|regulat|ban|lawsuit|processo|regula[cç][aã]o|proibi|multa|enforcement|atraso regulat)\b/i,
    pt: (sym, valueBrl, size) =>
      `O fio é regulatório. Isso muda o prêmio de risco de ${sym}: mais fricção pra venues → volatilidade. Com ~R$ ${brl(valueBrl)} na posição, o efeito é ${size} no valor em reais.`,
    en: (sym, valueBrl, size) =>
      `This is a regulatory thread. It changes ${sym}'s risk premium. With ~R$ ${brl(valueBrl)} in the position, the BRL mark is ${size}.`,
  },
  {
    re: /\b(etf|list(ing|ed)|listagem|launch|lan[cç]a|mainnet|upgrade|hard fork|airdrop)\b/i,
    pt: (sym, valueBrl) =>
      `A manchete aponta catalisador de narrativa/fluxo (listagem, produto ou upgrade). Isso pode atrair ou redistribuir liquidez em ${sym}; sua exposição (~R$ ${brl(valueBrl)}) amplifica o % — sem ser sinal de compra.`,
    en: (sym, valueBrl) =>
      `The headline points to a flow/narrative catalyst. That can reshuffle liquidity in ${sym}; your ~R$ ${brl(valueBrl)} exposure amplifies the % move — not a buy signal.`,
  },
  {
    re: /\b(partner|parceria|integrat|collab|binance|coinbase|okx|bybit|funding|raise)\b/i,
    pt: (sym, valueBrl) =>
      `Trata-se de parceria/distribuição/funding. Em tokens como ${sym}, isso altera percepção de adoção. Impacto: a posição de ~R$ ${brl(valueBrl)} marca o sentimento do fluxo, não lucro realizado.`,
    en: (sym, valueBrl) =>
      `It's about partnership/distribution/funding. Portfolio impact: your ~R$ ${brl(valueBrl)} marks flow sentiment, not realized P&L.`,
  },
  {
    re: /\b(unlock|vesting|desbloqueio|token unlock|cliff)\b/i,
    pt: (sym, valueBrl) =>
      `Desbloqueio/vesting aumenta oferta potencial. Se o mercado precificar pressão vendedora em ${sym}, sua fatia (~R$ ${brl(valueBrl)}) cai na marcação mesmo sem você vender.`,
    en: (sym, valueBrl) =>
      `Unlock/vesting raises potential float. If markets price selling pressure in ${sym}, your ~R$ ${brl(valueBrl)} marks down without you selling.`,
  },
  {
    re: /\b(volume|open interest|liquidat|funding rate|perp|futures|futuros)\b/i,
    pt: (sym, valueBrl) =>
      `A notícia é de microestrutura (volume/OI/funding). Isso move ${sym} via alavancagem; sua posição spot (~R$ ${brl(valueBrl)}) herda a volatilidade do perp.`,
    en: (sym, valueBrl) =>
      `This is microstructure (volume/OI/funding). Your spot (~R$ ${brl(valueBrl)}) inherits perp volatility.`,
  },
];

export function explainNewsForHoldingClient(opts: {
  symbol: string;
  title: string;
  valueBrl: number;
  lang?: "pt" | "en";
  change24hPct?: number | null;
  weightPct?: number | null;
}): string {
  const lang = opts.lang || "pt";
  const sym = opts.symbol.toUpperCase();
  const t = String(opts.title || "").replace(/\s+/g, " ").trim();
  const lower = t.toLowerCase();
  const size = sizeLabel(opts.valueBrl, lang);

  for (const theme of THEMES) {
    if (theme.re.test(lower)) {
      return lang === "en" ? theme.en(sym, opts.valueBrl, size) : theme.pt(sym, opts.valueBrl, size);
    }
  }

  const clipped = t.length > 110 ? `${t.slice(0, 107)}…` : t;
  const weight =
    opts.weightPct != null && Number.isFinite(opts.weightPct)
      ? lang === "en"
        ? ` (~${opts.weightPct.toFixed(0)}% of portfolio)`
        : ` (~${opts.weightPct.toFixed(0)}% da carteira)`
      : "";

  if (lang === "en") {
    return (
      `In plain terms: “${clipped}”. ` +
      `If the market treats that as new information on ${sym}, price can re-rate; your ~R$ ${brl(opts.valueBrl)}${weight} (${size} slice) only moves on the mark-to-market.`
    );
  }
  return (
    `Em português direto: “${clipped}”. ` +
    `Se o mercado tratar isso como informação nova sobre ${sym}, o preço pode se reavaliar; seus ~R$ ${brl(opts.valueBrl)}${weight} (fatia ${size}) só mexem na marcação a mercado.`
  );
}
