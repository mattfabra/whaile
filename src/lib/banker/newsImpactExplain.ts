/**
 * Client-safe news×holding explain (no LLM).
 * Plain language — no jargon, no pasted English headline as "why",
 * no wallet value (formatter prints that once).
 */

type Theme = {
  re: RegExp;
  pt: (sym: string) => string;
  en: (sym: string) => string;
};

const THEMES: Theme[] = [
  {
    re: /\b(hack|exploit|breach|drain|vulnerab|security incident|ataque|invas[aã]o)\b/i,
    pt: (sym) =>
      `A notícia fala de um risco de segurança (ataque ou falha). Em dias assim, o preço de ${sym} costuma oscilar mais.`,
    en: (sym) =>
      `The news is about a security risk (hack or bug). On days like this, ${sym} often moves more.`,
  },
  {
    re: /\b(sec|cftc|regulat|ban|lawsuit|processo|regula[cç][aã]o|proibi|multa|enforcement|atraso regulat)\b/i,
    pt: (sym) =>
      `A notícia é sobre regras ou governo. Isso deixa o mercado mais incerto sobre ${sym}, e o preço pode oscilar mais.`,
    en: (sym) =>
      `This news is about rules or government. That makes ${sym} feel more uncertain, so the price can swing.`,
  },
  {
    re: /\b(etf|list(ing|ed)|listagem|launch|lan[cç]a|mainnet|upgrade|hard fork|airdrop)\b/i,
    pt: (sym) =>
      `A manchete fala de algo novo (listagem, lançamento ou atualização) ligado a ${sym}. Em dias assim, o preço costuma oscilar mais.`,
    en: (sym) =>
      `The headline is about something new (listing, launch, or upgrade) tied to ${sym}. Prices often move more on days like this.`,
  },
  {
    re: /\b(partner|parceria|integrat|collab|binance|coinbase|okx|bybit|funding|raise)\b/i,
    pt: (sym) =>
      `A notícia é sobre parceria, integração ou capital. Isso pode mudar a expectativa em torno de ${sym} no curto prazo.`,
    en: (sym) =>
      `The news is about a partnership, integration, or funding. That can shift short-term expectations around ${sym}.`,
  },
  {
    re: /\b(unlock|vesting|desbloqueio|token unlock|cliff)\b/i,
    pt: (sym) =>
      `A notícia fala de tokens que vão ser liberados (mais oferta). O preço de ${sym} pode reagir nas próximas horas.`,
    en: (sym) =>
      `The news is about tokens being unlocked (more supply). ${sym} may react in the coming hours.`,
  },
  {
    re: /\b(volume|open interest|liquidat|funding rate|perp|futures|futuros)\b/i,
    pt: (sym) =>
      `A notícia é sobre negociação alavancada (futuros, liquidações, volume). ${sym} pode subir ou cair mais rápido no curto prazo.`,
    en: (sym) =>
      `The news is about leveraged trading (futures, liquidations, volume). ${sym} can move faster short-term.`,
  },
  {
    re: /\b(earnings|receita|lucro|guidance|revenue|resultado)\b/i,
    pt: (sym) =>
      `A notícia fala de resultados ou receita ligados a ${sym}. Em dias de balanço, o preço costuma oscilar mais.`,
    en: (sym) =>
      `The news is about earnings or revenue tied to ${sym}. Prices often swing more on results days.`,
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

  for (const theme of THEMES) {
    if (theme.re.test(lower)) {
      return lang === "en" ? theme.en(sym) : theme.pt(sym);
    }
  }

  // Neutral fallback — never paste the (often English) headline as the explanation.
  if (lang === "en") {
    return `The news mentions ${sym} directly; the price may react in the coming hours.`;
  }
  return `A notícia fala diretamente de ${sym}; o preço pode reagir nas próximas horas.`;
}
