/**
 * Structured banker alert context for Alfred (app + WhatsApp).
 * Presentation text stays formatBankerMessage; this object is metadata only.
 */
import type { BankerEvent, BankerEventType } from "./agentRules";

export type BankerContext = {
  alertId: string;
  type: BankerEventType;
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

const NEWS_TYPES: BankerEventType[] = ["why_moved", "related_news", "holding_move"];

export function isNewsLikeBankerType(type: BankerEventType): boolean {
  return NEWS_TYPES.includes(type);
}

export function bankerContextFromEvent(
  event: BankerEvent & { id?: string; createdAt?: string },
): BankerContext {
  const p = event.payload || {};
  const sym = typeof p.symbol === "string" ? p.symbol.toUpperCase() : undefined;
  return {
    alertId: event.id || `banker-${Date.now()}`,
    type: event.type,
    symbol: sym,
    assetName: typeof p.assetName === "string" ? p.assetName : sym,
    mint: typeof p.mint === "string" ? p.mint : undefined,
    headline: typeof p.newsTitle === "string" ? p.newsTitle : undefined,
    source: typeof p.newsSource === "string" ? p.newsSource : undefined,
    url: typeof p.newsUrl === "string" ? p.newsUrl : undefined,
    publishedAt: typeof p.publishedAt === "string" ? p.publishedAt : undefined,
    snippet: typeof p.snippet === "string" ? p.snippet : undefined,
    valueBrl: typeof p.valueBrl === "number" ? p.valueBrl : undefined,
    weightPct: typeof p.weightPct === "number" ? p.weightPct : undefined,
    change24hPct:
      p.change24hPct == null || !Number.isFinite(Number(p.change24hPct))
        ? null
        : Number(p.change24hPct),
    priceSource: "CoinGecko",
    createdAt: event.createdAt || new Date().toISOString(),
  };
}

/** User refers to a recent banker alert without naming the asset. */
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

/** Free-form asset panorama (not alert-grounded). */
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

/** Pick alert when user names an asset among recent alerts. */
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
      const re = new RegExp(`(?:^|[^a-z0-9])${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:[^a-z0-9]|$)`, "i");
      if (re.test(m)) return a;
    }
  }
  // ordinal: "o segundo", "2", "the second"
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
    .filter((a) => isNewsLikeBankerType(a.type))
    .filter((a) => {
      const t = Date.parse(a.createdAt);
      return Number.isFinite(t) && now - t <= maxAgeMs;
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function disambiguationPrompt(alerts: BankerContext[], lang: "pt" | "en"): string {
  const lines = alerts.slice(0, 3).map((a, i) => {
    const head = (a.headline || a.type).slice(0, 72);
    return `${i + 1}) ${a.symbol || "?"}: ${head}`;
  });
  if (lang === "en") {
    return `Which alert do you mean?\n${lines.join("\n")}\nReply with the asset (e.g. nvidia) or the number.`;
  }
  return `Sobre qual aviso?\n${lines.join("\n")}\nResponda com o ativo (ex.: nvidia) ou o número.`;
}
