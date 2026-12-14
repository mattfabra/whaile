import { newsSearchTerms } from "./catalog.ts";
import type { RankedHeadline } from "./types.ts";

const THEME_BOOST: Array<{ re: RegExp; w: number; kind: string }> = [
  { re: /\b(etf|sec|cftc|regul|ban|lawsuit|approv|aprov)/i, w: 2.2, kind: "regulation" },
  { re: /\b(hack|exploit|breach|drain|vulnerab|rug)/i, w: 2.5, kind: "security" },
  { re: /\b(unlock|vesting|airdrop|token unlock)/i, w: 2.0, kind: "tokenomics" },
  { re: /\b(partnership|integra|launch|mainnet|upgrade|staking)/i, w: 1.6, kind: "product" },
  { re: /\b(fed|fomc|cpi|infla|interest rate|taxa de juros|selic)/i, w: 1.8, kind: "macro" },
  { re: /\b(earnings|receita|lucro|guidance|revenue)/i, w: 1.9, kind: "earnings" },
];

function hoursAgo(iso: string): number {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return 48;
  return Math.max(0, (Date.now() - t) / 3_600_000);
}

function freshnessScore(hours: number): number {
  if (hours <= 6) return 3;
  if (hours <= 24) return 2;
  if (hours <= 48) return 1;
  return 0.2;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Short tickers need whole-word match; longer names may be substrings. */
export function termMentionsAsset(haystack: string, term: string): boolean {
  const t = term.trim().toLowerCase();
  if (!t) return false;
  const hay = haystack.toLowerCase();
  if (t.length <= 4) {
    const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegExp(t)}(?:[^a-z0-9]|$)`, "i");
    return re.test(hay);
  }
  return hay.includes(t);
}

export function scoreHeadlineForSymbol(
  article: { title: string; snippet?: string; publishedAt: string; source?: string },
  symbol: string,
): { score: number; matchKind: string; cited: boolean } {
  const hay = `${article.title} ${article.snippet || ""}`;
  const terms = newsSearchTerms(symbol);
  let score = 0;
  let matchKind = "weak";
  let cited = false;

  for (const term of terms) {
    if (!term) continue;
    if (termMentionsAsset(hay, term)) {
      cited = true;
      score += term.length <= 4 ? 2.5 : 4;
      matchKind = "symbol";
    }
  }

  // Theme + recency only rank cited headlines — never clear the gate alone.
  if (!cited) {
    return { score: 0, matchKind: "weak", cited: false };
  }

  for (const theme of THEME_BOOST) {
    if (theme.re.test(hay)) {
      score += theme.w;
      matchKind = `${matchKind}+${theme.kind}`;
    }
  }

  score += freshnessScore(hoursAgo(article.publishedAt));
  if (/coindesk|the\s*block|decrypt|reuters|bloomberg|cointelegraph/i.test(article.source || "")) {
    score += 0.4;
  }

  return { score, matchKind, cited: true };
}

export function rankHeadlinesForHoldings(
  articles: Array<{
    id?: string;
    title: string;
    url: string;
    source: string;
    publishedAt: string;
    snippet?: string;
    provider?: string;
  }>,
  symbols: string[],
  limit = 8,
): RankedHeadline[] {
  const syms = [...new Set(symbols.map((s) => s.trim().toUpperCase()).filter(Boolean))];
  if (!articles.length || !syms.length) return [];

  const scored: RankedHeadline[] = [];
  for (const a of articles) {
    if (!a.title?.trim() || !a.url?.startsWith("https://")) continue;
    let best = 0;
    let kind = "weak";
    let matchedSymbol: string | undefined;
    for (const sym of syms) {
      const r = scoreHeadlineForSymbol(a, sym);
      if (!r.cited) continue;
      if (r.score > best) {
        best = r.score;
        kind = r.matchKind;
        matchedSymbol = sym;
      }
    }
    // Must cite a holding; theme/recency alone never passes.
    if (!matchedSymbol || best < 2.5) continue;
    scored.push({
      id: a.id || a.url,
      title: a.title.trim(),
      url: a.url,
      source: a.source || "news",
      publishedAt: a.publishedAt,
      snippet: a.snippet,
      score: best,
      matchKind: kind,
      matchedSymbol,
      provider: a.provider,
    });
  }

  scored.sort((x, y) => y.score - x.score || Date.parse(y.publishedAt) - Date.parse(x.publishedAt));
  const seen = new Set<string>();
  const out: RankedHeadline[] = [];
  for (const row of scored) {
    const key = row.url.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
    if (out.length >= limit) break;
  }
  return out;
}
