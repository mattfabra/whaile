/**
 * Client-safe news×holding explain (no LLM).
 * Plain language for beginner/intermediate investors — no jargon.
 * Never invents prices — only uses the provided valueBrl / change24hPct.
 */

function brl(n: number): string {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function sizeLabel(valueBrl: number, lang: "pt" | "en"): string {
  if (valueBrl >= 500) return lang === "en" ? "a meaningful part" : "uma parte importante";
  if (valueBrl >= 100) return lang === "en" ? "a noticeable part" : "uma parte perceptível";
  return lang === "en" ? "a small part" : "uma parte pequena";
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
      `A notícia fala de um risco de segurança (ataque ou falha). Quando isso acontece, muita gente vende ${sym} com medo e o preço costuma cair rápido. O valor da sua posição (~R$ ${brl(valueBrl)}) muda na tela — a Whaile não vende sozinha.`,
    en: (sym, valueBrl) =>
      `The news is about a security risk (hack or bug). People often sell ${sym} in fear, so the price can drop fast. Your position (~R$ ${brl(valueBrl)}) updates on screen — Whaile does not sell for you.`,
  },
  {
    re: /\b(sec|cftc|regulat|ban|lawsuit|processo|regula[cç][aã]o|proibi|multa|enforcement|atraso regulat)\b/i,
    pt: (sym, valueBrl, size) =>
      `A notícia é sobre regras ou governo (aprovação, atraso, proibição, multa). Isso deixa o mercado mais incerto sobre ${sym}, e o preço pode oscilar mais. Como você tem ~R$ ${brl(valueBrl)} nisso (${size} da carteira), o valor em reais sobe ou desce junto — sem você precisar fazer nada.`,
    en: (sym, valueBrl, size) =>
      `This news is about rules or government (approval, delay, ban, fine). That makes ${sym} feel more uncertain, so the price can swing. With ~R$ ${brl(valueBrl)} (${size} of your portfolio), your BRL value moves with it — you don’t have to do anything.`,
  },
  {
    re: /\b(etf|list(ing|ed)|listagem|launch|lan[cç]a|mainnet|upgrade|hard fork|airdrop)\b/i,
    pt: (sym, valueBrl) =>
      `A manchete fala de algo novo (listagem, lançamento ou atualização) que pode atrair ou afastar compradores de ${sym}. Sua posição (~R$ ${brl(valueBrl)}) acompanha essa variação. Isso não é um “sinal de compra” — só contexto.`,
    en: (sym, valueBrl) =>
      `The headline is about something new (listing, launch, or upgrade) that can bring buyers in or push them away from ${sym}. Your position (~R$ ${brl(valueBrl)}) moves with that. This is context, not a buy signal.`,
  },
  {
    re: /\b(partner|parceria|integrat|collab|binance|coinbase|okx|bybit|funding|raise)\b/i,
    pt: (sym, valueBrl) =>
      `A notícia é sobre parceria, integração ou dinheiro novo entrando. Isso pode melhorar (ou piorar) a expectativa em torno de ${sym}. O que você vê na carteira (~R$ ${brl(valueBrl)}) é o preço de mercado atualizado — não lucro já sacado.`,
    en: (sym, valueBrl) =>
      `The news is about a partnership, integration, or new funding. That can improve or hurt expectations around ${sym}. What you see (~R$ ${brl(valueBrl)}) is the live market price — not cash you’ve already taken out.`,
  },
  {
    re: /\b(unlock|vesting|desbloqueio|token unlock|cliff)\b/i,
    pt: (sym, valueBrl) =>
      `A notícia fala de tokens que vão ser liberados (mais oferta no mercado). Se muita gente vender ${sym} nesse momento, o preço pode cair — e sua fatia (~R$ ${brl(valueBrl)}) desce na tela mesmo sem você vender.`,
    en: (sym, valueBrl) =>
      `The news is about tokens being unlocked (more supply hitting the market). If many people sell ${sym} then, the price can fall — and your slice (~R$ ${brl(valueBrl)}) drops on screen even if you don’t sell.`,
  },
  {
    re: /\b(volume|open interest|liquidat|funding rate|perp|futures|futuros)\b/i,
    pt: (sym, valueBrl) =>
      `A notícia é sobre negociação alavancada (futuros, liquidações, volume alto). Isso costuma fazer ${sym} subir ou cair mais rápido no curto prazo. Sua posição à vista (~R$ ${brl(valueBrl)}) sente essa oscilação.`,
    en: (sym, valueBrl) =>
      `The news is about leveraged trading (futures, liquidations, high volume). That often makes ${sym} move faster short-term. Your spot position (~R$ ${brl(valueBrl)}) feels that swing.`,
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
        ? ` (~${opts.weightPct.toFixed(0)}% of your portfolio)`
        : ` (~${opts.weightPct.toFixed(0)}% da sua carteira)`
      : "";

  if (lang === "en") {
    return (
      `In plain words: “${clipped}”. ` +
      `If traders treat that as important for ${sym}, the price can move. Your ~R$ ${brl(opts.valueBrl)}${weight} (${size}) only changes on the screen until you decide to act.`
    );
  }
  return (
    `Em palavras simples: “${clipped}”. ` +
    `Se o mercado achar isso importante para ${sym}, o preço pode mexer. Seus ~R$ ${brl(opts.valueBrl)}${weight} (${size}) só mudam na tela até você decidir o que fazer.`
  );
}
