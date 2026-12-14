/** Edge copy of banker alert context helpers (Deno — keep in sync with src/lib/banker/bankerContext.ts). */

export type BankerEventType =
  | "holding_move"
  | "why_moved"
  | "related_news"
  | "idle_cash"
  | "concentration_risk"
  | "rebalance_proposal"
  | "lending_opportunity";

export type BankerContext = {
  alertId: string;
  type: BankerEventType | string;
  symbol?: string;
  assetName?: string;
  mint?: string;
  headline?: string;
  source?: string;
  url?: string;
  publishedAt?: string;
  snippet?: string;
  valueBrl?: number;
  weightPct?: number;
  change24hPct?: number | null;
  priceSource?: string;
  createdAt: string;
};

const NEWS_TYPES = new Set(["why_moved", "related_news", "holding_move"]);

export function isNewsLikeBankerType(type: string): boolean {
  return NEWS_TYPES.has(type);
}

export function refersToBankerAlert(message: string): boolean {
  const m = String(message || "").trim().toLowerCase();
  if (!m) return false;
  return (
    /\b(essa|esta|that|this)\s+(not[ií]cia|news|aviso|alert)\b/i.test(m) ||
    /\b(como\s+(isso|isto|ela|ele)\s+me\s+afeta|how\s+(does\s+)?(this|it)\s+affect)\b/i.test(m) ||
    /\b(explica\s+(melhor|isso|a\s+not[ií]cia)|explain\s+(better|this|that|the\s+news))\b/i.test(m) ||
    /\b(quero\s+entender\s+melhor|want\s+to\s+understand\s+better)\b/i.test(m) ||
    /\b(e\s+a[ií]\??|what\s+about\s+(that|this))\b/i.test(m) ||
    /\b(sobre\s+(essa|esta|that|this)\s+(not[ií]cia|news))\b/i.test(m)
  );
}

export function asksGeneralAssetPanorama(message: string): boolean {
  const m = String(message || "").trim().toLowerCase();
  return (
    /\b(como\s+est[aá]\s+(a\s+)?|how\s+is\s+|o\s+que\s+est[aá]\s+acontecendo\s+com|what('?s|\s+is)\s+happening\s+with)\b/i.test(
      m,
    ) && !refersToBankerAlert(m)
  );
}

const ALIAS_HINTS: Record<string, string[]> = {
  BTC: ["btc", "bitcoin"],
  ETH: ["eth", "ethereum", "ether"],
  SOL: ["sol", "solana"],
  HYPE: ["hype", "hyperliquid"],
  NVDAX: ["nvdax", "nvda", "nvidia", "jensen"],
  TSLAX: ["tslax", "tsla", "tesla", "elon"],
  AAPLX: ["aaplx", "aapl", "apple"],
  MSFTX: ["msftx", "msft", "microsoft"],
  GOOGLX: ["googlx", "googl", "google", "alphabet"],
  METAX: ["metax", "meta", "facebook"],
  AMZNX: ["amznx", "amzn", "amazon"],
  COINX: ["coinx", "coin", "coinbase"],
  MSTRX: ["mstrx", "mstr", "microstrategy", "strategy"],
  JUP: ["jup", "jupiter"],
  ZEC: ["zec", "zcash"],
};

function aliasesForSymbol(symbol: string): string[] {
  const s = symbol.toUpperCase();
  const base = s.replace(/X$/i, "");
  return [...new Set([s.toLowerCase(), base.toLowerCase(), ...(ALIAS_HINTS[s] || [])])];
}

export function resolveBankerAlertByMention(
  message: string,
  alerts: BankerContext[],
): BankerContext | null {
  const m = String(message || "").toLowerCase();
  if (!m || !alerts.length) return null;
  for (const a of alerts) {
    if (!a.symbol) continue;
    for (const alias of aliasesForSymbol(a.symbol)) {
      if (alias.length <= 2) continue;
      const re = new RegExp(
        `(?:^|[^a-z0-9])${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:[^a-z0-9]|$)`,
        "i",
      );
      if (re.test(m)) return a;
    }
  }
  if (/\b(primeiro|1[oº]?|first|1)\b/i.test(m) && alerts[0]) return alerts[0];
  if (/\b(segundo|2[oº]?|second|2)\b/i.test(m) && alerts[1]) return alerts[1];
  if (/\b(terceiro|3[oº]?|third|3)\b/i.test(m) && alerts[2]) return alerts[2];
  return null;
}

export function recentNewsBankerAlerts(
  alerts: BankerContext[],
  maxAgeMs = 30 * 60 * 1000,
  now = Date.now(),
): BankerContext[] {
  return alerts
    .filter((a) => isNewsLikeBankerType(String(a.type)))
    .filter((a) => {
      const t = Date.parse(a.createdAt);
      return Number.isFinite(t) && now - t <= maxAgeMs;
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function disambiguationPrompt(alerts: BankerContext[], lang: "pt" | "en"): string {
  const lines = alerts.slice(0, 3).map((a, i) => {
    const head = (a.headline || String(a.type)).slice(0, 72);
    return `${i + 1}) ${a.symbol || "?"}: ${head}`;
  });
  if (lang === "en") {
    return `Which alert do you mean?\n${lines.join("\n")}\nReply with the asset (e.g. nvidia) or the number.`;
  }
  return `Sobre qual aviso?\n${lines.join("\n")}\nResponda com o ativo (ex.: nvidia) ou o número.`;
}

export function formatBankerExplainPromptBlock(
  alert: BankerContext,
  lang: "pt" | "en",
): string {
  const lines = [
    `alertId: ${alert.alertId}`,
    `type: ${alert.type}`,
    `symbol: ${alert.symbol || "—"}`,
    `headline: ${alert.headline || "—"}`,
    `source: ${alert.source || "—"}`,
    `url: ${alert.url || "—"}`,
    `valueBrl: ${alert.valueBrl ?? "—"}`,
    `weightPct: ${alert.weightPct ?? "—"}`,
    `change24hPct: ${alert.change24hPct ?? "—"}`,
    `priceSource: ${alert.priceSource || "CoinGecko"}`,
    `createdAt: ${alert.createdAt}`,
  ];
  if (lang === "en") {
    return (
      `\n\nBANKER ALERT CONTEXT (explain-alert mode)\n` +
      `The user is asking about THIS alert. Ground the answer on this headline/source only.\n` +
      `${lines.join("\n")}\n` +
      `Response format (user's language — match the user's latest message language):\n` +
      `1) What the news says: 1–2 sentences from the headline/snippet only. If only a headline, say so.\n` +
      `2) Why it may matter for ${alert.symbol || "the asset"}: mechanism, no price prediction from whaile.\n` +
      `3) In their wallet: value, weight, 24h change. Optional sensitivity (e.g. each 10% moves ~R$ X). Analyst targets only as "according to analysts" with named source/link.\n` +
      `4) To watch: one factual follow-up line.\n` +
      `5) Source with link. Closing: nothing runs without confirmation. Offer "want a general overview?" — do NOT dump the overview now.\n` +
      `Rules: never invent facts (resignation, lawsuits, etc.) not in a linked source. Extra context only after, short, labelled "other context:", with source+date. Brand: whaile.`
    );
  }
  return (
    `\n\nCONTEXTO DO AVISO DO BANKER (modo explicar aviso)\n` +
    `O usuário pergunta sobre ESTE aviso. A resposta parte desta manchete/fonte.\n` +
    `${lines.join("\n")}\n` +
    `Formato da resposta (idioma da mensagem do usuário):\n` +
    `1) O que a notícia diz: 1–2 frases só com a manchete/trecho. Se só houver manchete, diga isso.\n` +
    `2) Por que pode importar para ${alert.symbol || "o ativo"}: mecanismo, sem prever preço pela whaile.\n` +
    `3) Na sua carteira: valor, peso, variação 24h. Sensibilidade opcional. Preço-alvo só "conforme os analistas" com fonte/link.\n` +
    `4) Para acompanhar: 1 linha factual.\n` +
    `5) Fonte com link. Fechamento: nada roda sem confirmação. Ofereça "quer o panorama geral?" — NÃO despeje o panorama agora.\n` +
    `Regras: não afirme fatos (renúncia, processo etc.) fora de fonte com link. Contexto extra só depois, curto, marcado "outro contexto:", com fonte+data. Marca: whaile.`
  );
}
