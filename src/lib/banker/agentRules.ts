/**
 * Regras puras do Whaile Banker (agente proativo).
 * Sem I/O — testável e compartilhado entre app e edge.
 */
import { explainNewsForHoldingClient } from "./newsImpactExplain";

export type BankerEventType =
  | "holding_move"
  | "why_moved"
  | "related_news"
  | "idle_cash"
  | "concentration_risk"
  | "rebalance_proposal"
  | "lending_opportunity";

export interface BankerNewsArticle {
  title: string;
  source: string;
  url: string;
  date?: string;
}

/** Keep news source labels short so chat bubbles never force horizontal scroll. */
export function truncateNewsSource(source: string, max = 28): string {
  const clean = source.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

export interface BankerHolding {
  symbol: string;
  mint?: string;
  /** Valor em BRL da posição (ou USD se brlRate ausente — caller normaliza). */
  valueBrl: number;
  /** Quantidade do token (pra montar proposta de swap sem inventar). */
  amountTokens?: number;
  /** Variação 24h em % (CoinGecko). */
  change24hPct?: number | null;
}

export interface BankerPortfolioSnapshot {
  holdings: BankerHolding[];
  totalBrl: number;
  usdcBrl: number;
  lendingApyPct?: number | null;
  lendingToken?: string | null;
}

export interface BankerEvent {
  type: BankerEventType;
  /** Chave estável pra dedupe (tipo + símbolo/tema). */
  dedupeKey: string;
  title: string;
  body: string;
  /** Dados estruturados pra CTA / rebalance — nunca executa sozinho. */
  payload?: Record<string, unknown>;
  severity: "info" | "caution" | "opportunity";
}

export interface RebalanceLeg {
  symbol: string;
  action: "reduce" | "increase" | "keep";
  fromPct: number;
  toPct: number;
  deltaBrl: number;
}

/** Limiar padrão: move se |Δ%| ≥ 5 e impacto ≥ R$ 15 (ou o maior dos dois critérios juntos). */
export const MOVE_PCT_THRESHOLD = 5;
export const MOVE_BRL_THRESHOLD = 15;
export const CONCENTRATION_PCT = 60;
export const IDLE_CASH_BRL = 50;
export const REBALANCE_TARGET_MAX_PCT = 50;

export function brlFmt(n: number): string {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function holdingImpactBrl(valueBrl: number, change24hPct: number): number {
  if (!(valueBrl > 0) || !Number.isFinite(change24hPct)) return 0;
  // Aproximação: valor atual implica variação ~ v * c / (100 + c) no período.
  const c = change24hPct;
  if (c <= -99.9) return valueBrl;
  return Math.abs((valueBrl * c) / (100 + c));
}

export function shouldAlertHoldingMove(
  valueBrl: number,
  change24hPct: number | null | undefined,
  opts?: { pct?: number; brl?: number },
): boolean {
  if (change24hPct == null || !Number.isFinite(change24hPct)) return false;
  if (!(valueBrl > 0)) return false;
  const pct = opts?.pct ?? MOVE_PCT_THRESHOLD;
  const brl = opts?.brl ?? MOVE_BRL_THRESHOLD;
  const impact = holdingImpactBrl(valueBrl, change24hPct);
  return Math.abs(change24hPct) >= pct && impact >= brl;
}

/** Filtra tópicos já enviados (dedupe por chave). */
export function filterFreshBankerEvents(
  events: BankerEvent[],
  recentKeys: Iterable<string>,
): BankerEvent[] {
  const recent = new Set(recentKeys);
  return events.filter((e) => !recent.has(e.dedupeKey));
}

/** Manchete clara o bastante para uma linha "Por quê" (sem inventar além do título). */
export function isClearNewsHeadline(title: string): boolean {
  const t = title.replace(/\s+/g, " ").trim();
  if (t.length < 28 || t.length > 160) return false;
  const words = t.split(" ").filter((w) => /[A-Za-zÀ-ÿ]{3,}/.test(w));
  if (words.length < 4) return false;
  if (/^[A-Z0-9\s\-_|]+$/.test(t) && t === t.toUpperCase()) return false;
  return true;
}

export function buildHoldingMoveEvent(
  h: BankerHolding,
  lang: "pt" | "en" = "pt",
): BankerEvent | null {
  const ch = h.change24hPct;
  if (ch == null || !shouldAlertHoldingMove(h.valueBrl, ch)) return null;
  const impact = holdingImpactBrl(h.valueBrl, ch);
  const up = ch > 0;
  const sym = h.symbol.toUpperCase();
  const title = lang === "en"
    ? `${sym} ${up ? "up" : "down"} ~${Math.abs(ch).toFixed(1)}% in 24h`
    : `${sym} ${up ? "subiu" : "caiu"} ~${Math.abs(ch).toFixed(1)}% em 24h`;
  return {
    type: "holding_move",
    dedupeKey: `holding_move:${sym}`,
    severity: up ? "opportunity" : "caution",
    title,
    body: title,
    payload: { symbol: sym, mint: h.mint, change24hPct: ch, valueBrl: h.valueBrl, impactBrl: impact },
  };
}

export function buildConcentrationEvent(
  snap: BankerPortfolioSnapshot,
  lang: "pt" | "en" = "pt",
): BankerEvent | null {
  if (!(snap.totalBrl > 0) || !snap.holdings.length) return null;
  const ranked = [...snap.holdings].sort((a, b) => b.valueBrl - a.valueBrl);
  const top = ranked[0];
  const pct = (top.valueBrl / snap.totalBrl) * 100;
  if (pct < CONCENTRATION_PCT) return null;
  const sym = top.symbol.toUpperCase();
  const drop20 = top.valueBrl * 0.2;
  const title = lang === "en" ? `High concentration in ${sym}` : `Concentração alta em ${sym}`;
  return {
    type: "concentration_risk",
    dedupeKey: `concentration:${sym}`,
    severity: "caution",
    title,
    body: title,
    payload: { symbol: sym, weightPct: pct, valueBrl: top.valueBrl, drop20Brl: drop20 },
  };
}

export function buildIdleCashEvent(
  snap: BankerPortfolioSnapshot,
  lang: "pt" | "en" = "pt",
): BankerEvent | null {
  if (!(snap.usdcBrl >= IDLE_CASH_BRL)) return null;
  const apy = snap.lendingApyPct;
  const lendLine =
    apy != null && apy > 0 && snap.lendingToken
      ? (lang === "en"
        ? `${snap.lendingToken} lending shows an estimated APY near **${apy.toFixed(1)}%**. (protocol; not a guarantee).`
        : `Em lending de ${snap.lendingToken} o APY estimado está perto de **${apy.toFixed(1)}% a.a.** (protocolo; não é garantia).`)
      : (lang === "en"
        ? `One common option is putting part into stablecoin lending — with protocol risks.`
        : `Uma opção comum é colocar parte em lending de stable — com riscos de protocolo.`);
  return {
    type: "idle_cash",
    dedupeKey: "idle_cash",
    severity: "opportunity",
    title: lang === "en" ? "Idle cash in the wallet" : "Caixa parado na carteira",
    body:
      lang === "en"
        ? `About **R$ ${brlFmt(snap.usdcBrl)}** sits in idle stablecoins.\n` +
          `${lendLine}\n` +
          `Want me to prepare a deposit for you to review?`
        : `Há cerca de **R$ ${brlFmt(snap.usdcBrl)}** em stablecoin ociosa.\n` +
          `${lendLine}\n` +
          `Quer que eu prepare um depósito pra você revisar?`,
    payload: { usdcBrl: snap.usdcBrl, lendingApyPct: apy, lendingToken: snap.lendingToken },
  };
}

/**
 * Rebalance simples: se o maior ativo > alvo, sugere reduzir até REBALANCE_TARGET_MAX_PCT
 * e aumentar stable/caixa com o delta.
 */
export function buildRebalanceProposal(
  snap: BankerPortfolioSnapshot,
  lang: "pt" | "en" = "pt",
): BankerEvent | null {
  if (!(snap.totalBrl > 0) || snap.holdings.length < 1) return null;
  const ranked = [...snap.holdings].sort((a, b) => b.valueBrl - a.valueBrl);
  const top = ranked[0];
  const fromPct = (top.valueBrl / snap.totalBrl) * 100;
  if (fromPct < CONCENTRATION_PCT) return null;

  const toPct = REBALANCE_TARGET_MAX_PCT;
  const targetValue = snap.totalBrl * (toPct / 100);
  const deltaBrl = top.valueBrl - targetValue;
  if (!(deltaBrl >= MOVE_BRL_THRESHOLD)) return null;

  const sym = top.symbol.toUpperCase();
  const legs: RebalanceLeg[] = [
    { symbol: sym, action: "reduce", fromPct, toPct, deltaBrl: -deltaBrl },
    {
      symbol: "USDC",
      action: "increase",
      fromPct: (snap.usdcBrl / snap.totalBrl) * 100,
      toPct: ((snap.usdcBrl + deltaBrl) / snap.totalBrl) * 100,
      deltaBrl,
    },
  ];

  const tokenAmount =
    top.amountTokens && top.valueBrl > 0
      ? (top.amountTokens * deltaBrl) / top.valueBrl
      : null;

  return {
    type: "rebalance_proposal",
    dedupeKey: `rebalance:${sym}`,
    severity: "caution",
    title: lang === "en" ? `Rebalance idea · ${sym}` : `Proposta de rebalance · ${sym}`,
    body:
      lang === "en"
        ? `I looked at your wallet: **${sym}** is ~${fromPct.toFixed(0)}% of the total.\n` +
          `Idea: trim toward ~${toPct}% (move about **R$ ${brlFmt(deltaBrl)}** into USDC/reserve).\n` +
          `That lowers single-asset risk; it does not guarantee gains.\n` +
          `If you want, I open the swap confirmation for you to review and sign — nothing runs on its own.`
        : `Olhei sua carteira: **${sym}** está com ~${fromPct.toFixed(0)}% do total.\n` +
          `Sugestão: reduzir para ~${toPct}% (mover cerca de **R$ ${brlFmt(deltaBrl)}** para USDC/reserva).\n` +
          `Isso diminui o risco de um único ativo; não garante ganho.\n` +
          `Se topar, abro a confirmação de swap pra você revisar e assinar — nada executa sozinho.`,
    payload: {
      legs,
      symbol: sym,
      deltaBrl,
      fromPct,
      toPct,
      fromToken: sym,
      toToken: "USDC",
      amountTokens: tokenAmount,
      mint: top.mint,
    },
  };
}

/**
 * Enriquece um movimento com notícia real (RSS cruzado).
 * Sem artigo válido → null (nunca inventa manchete).
 */
export function buildWhyMovedEvent(
  h: BankerHolding,
  article: BankerNewsArticle,
  lang: "pt" | "en" = "pt",
): BankerEvent | null {
  const ch = h.change24hPct;
  if (ch == null || !shouldAlertHoldingMove(h.valueBrl, ch)) return null;
  if (!article.title?.trim() || !article.source?.trim() || !article.url?.startsWith("https://")) {
    return null;
  }
  const impact = holdingImpactBrl(h.valueBrl, ch);
  const up = ch > 0;
  const sym = h.symbol.toUpperCase();
  const clear = isClearNewsHeadline(article.title);
  const title = lang === "en"
    ? `Why did ${sym} ${up ? "rise" : "fall"}?`
    : `Por que ${sym} ${up ? "subiu" : "caiu"}?`;
  return {
    type: "why_moved",
    dedupeKey: `why_moved:${sym}`,
    severity: up ? "opportunity" : "caution",
    title,
    body: title,
    payload: {
      symbol: sym,
      change24hPct: ch,
      valueBrl: h.valueBrl,
      impactBrl: impact,
      newsTitle: article.title.trim(),
      newsUrl: article.url,
      newsSource: article.source.trim(),
      headlineClear: clear,
      whyExplanation: clear
        ? explainNewsForHoldingClient({
            symbol: sym,
            title: article.title.trim(),
            valueBrl: h.valueBrl,
            change24hPct: ch,
            lang,
          })
        : null,
    },
  };
}

/** Notícia cruzada só se o ativo pesa na carteira (≥ R$ limiar), mesmo sem move extremo. */
export function buildRelatedNewsEvent(
  h: BankerHolding,
  article: BankerNewsArticle,
  totalBrl: number,
  lang: "pt" | "en" = "pt",
): BankerEvent | null {
  if (!(h.valueBrl >= MOVE_BRL_THRESHOLD) || !(totalBrl > 0)) return null;
  if (!article.title?.trim() || !article.source?.trim() || !article.url?.startsWith("https://")) {
    return null;
  }
  const weight = (h.valueBrl / totalBrl) * 100;
  if (weight < 5) return null;
  const sym = h.symbol.toUpperCase();
  const clear = isClearNewsHeadline(article.title);
  const title = lang === "en" ? `News about your ${sym}` : `Notícia sobre o seu ${sym}`;
  return {
    type: "related_news",
    dedupeKey: `related_news:${sym}`,
    severity: "info",
    title,
    body: title,
    payload: {
      symbol: sym,
      valueBrl: h.valueBrl,
      weightPct: weight,
      change24hPct: h.change24hPct ?? null,
      newsTitle: article.title.trim(),
      newsUrl: article.url,
      newsSource: article.source.trim(),
      headlineClear: clear,
      whyExplanation: clear
        ? explainNewsForHoldingClient({
            symbol: sym,
            title: article.title.trim(),
            valueBrl: h.valueBrl,
            weightPct: weight,
            change24hPct: h.change24hPct,
            lang,
          })
        : null,
    },
  };
}

export function buildLendingOpportunityEvent(
  snap: BankerPortfolioSnapshot,
  lang: "pt" | "en" = "pt",
): BankerEvent | null {
  if (!(snap.usdcBrl >= IDLE_CASH_BRL)) return null;
  const apy = snap.lendingApyPct;
  if (apy == null || !(apy > 0) || !snap.lendingToken) return null;
  return {
    type: "lending_opportunity",
    dedupeKey: "lending_opportunity",
    severity: "opportunity",
    title: lang === "en"
      ? `Idle cash could earn · ${snap.lendingToken}`
      : `Caixa pode render · ${snap.lendingToken}`,
    body:
      lang === "en"
        ? `~**R$ ${brlFmt(snap.usdcBrl)}** is idle and **${snap.lendingToken}** lending shows ~**${apy.toFixed(1)}%** APY.\n` +
          `APY changes with the protocol and is not a guarantee. I can prepare the deposit for you to sign only.`
        : `Há ~**R$ ${brlFmt(snap.usdcBrl)}** parado e o lending de **${snap.lendingToken}** mostra APY estimado ~**${apy.toFixed(1)}% a.a.**\n` +
          `APY muda com o protocolo e não é garantia. Posso montar o depósito pra você só assinar.`,
    payload: { usdcBrl: snap.usdcBrl, lendingApyPct: apy, lendingToken: snap.lendingToken },
  };
}

/** Gera o pacote de eventos a partir do snapshot (ordem: move → concentração → caixa → rebalance). */
export function evaluateBankerPortfolio(
  snap: BankerPortfolioSnapshot,
  lang: "pt" | "en" = "pt",
): BankerEvent[] {
  const events: BankerEvent[] = [];
  for (const h of snap.holdings) {
    const move = buildHoldingMoveEvent(h, lang);
    if (move) events.push(move);
  }
  const conc = buildConcentrationEvent(snap, lang);
  if (conc) events.push(conc);
  const lendOpp = buildLendingOpportunityEvent(snap, lang);
  if (lendOpp) events.push(lendOpp);
  else {
    const idle = buildIdleCashEvent(snap, lang);
    if (idle) events.push(idle);
  }
  const reb = buildRebalanceProposal(snap, lang);
  if (reb) events.push(reb);
  return events;
}

function newsHeadlineLine(title: string, source: string, url: string): string {
  const src = truncateNewsSource(source);
  return `[${title.trim()}](${url}) — ${src}`;
}

function actionsLine(locale: "pt" | "en"): string {
  return locale === "en"
    ? "What you can do: hold · review · ask for a rebalance to sign — nothing runs alone."
    : "O que você pode fazer: ficar na posição · revisar · pedir rebalance pra assinar — nada roda sozinho.";
}

/** Soft close for news alerts — no action jargon. */
function newsAskLine(locale: "pt" | "en"): string {
  return locale === "en"
    ? "Want to understand better? Ask whaile AI. Nothing happens without your confirmation."
    : "Quer entender melhor? Pergunte para a whaile IA. Nada é feito sem a sua confirmação.";
}

function walletHoldingLine(
  locale: "pt" | "en",
  opts: { symbol: string; valueBrl: number; weightPct?: number; change24hPct?: number | null },
): string {
  const sym = opts.symbol;
  const value = brlFmt(opts.valueBrl);
  const weight =
    opts.weightPct != null && Number.isFinite(opts.weightPct) && opts.weightPct > 0
      ? Math.round(opts.weightPct)
      : null;
  const ch = opts.change24hPct;
  const chPart =
    ch != null && Number.isFinite(ch)
      ? locale === "en"
        ? ` Last 24h: ${ch > 0 ? "+" : ""}${ch.toFixed(1)}%.`
        : ` Últimas 24h: ${ch > 0 ? "+" : ""}${ch.toFixed(1)}%.`
      : "";
  if (locale === "en") {
    return `In your wallet: R$ ${value} in ${sym}${weight != null ? ` (${weight}% of net worth)` : ""}.${chPart}`;
  }
  return `Na sua carteira: R$ ${value} em ${sym}${weight != null ? ` (${weight}% do patrimônio)` : ""}.${chPart}`;
}

function footerLines(
  locale: "pt" | "en",
  opts: { newsSource?: string | null },
): string[] {
  const news = opts.newsSource ? truncateNewsSource(opts.newsSource) : null;
  if (locale === "en") {
    return [
      news ? `source: CoinGecko (price) · ${news} (news)` : "source: CoinGecko (price)",
      "This is not investment advice.",
    ];
  }
  return [
    news ? `fonte: CoinGecko (preço) · ${news} (notícia)` : "fonte: CoinGecko (preço)",
    "Isso não é recomendação de investimento.",
  ];
}

function composeBankerMessage(
  locale: "pt" | "en",
  title: string,
  blocks: Array<string | null | undefined>,
  footer: { newsSource?: string | null },
): string {
  const body = blocks.filter((b) => !!b && String(b).trim()).join("\n\n");
  return [`*${title}*`, body, footerLines(locale, footer).join("\n")]
    .filter(Boolean)
    .join("\n\n")
    .replace(/\*\*/g, "*");
}

function formatBankerMessageEn(event: BankerEvent): string {
  const p = event.payload || {};
  const sym = String(p.symbol || "");
  const ch = Number(p.change24hPct);
  const impact = Number(p.impactBrl);
  const value = Number(p.valueBrl);
  const newsTitle = String(p.newsTitle || "");
  const newsUrl = String(p.newsUrl || "");
  const newsSource = String(p.newsSource || "");
  const why =
    p.headlineClear && p.whyExplanation
      ? `Why: ${String(p.whyExplanation)}`
      : null;

  switch (event.type) {
    case "holding_move": {
      const up = ch > 0;
      const title = `${sym} ${up ? "up" : "down"} ~${Math.abs(ch).toFixed(1)}% in 24h`;
      return composeBankerMessage(
        "en",
        title,
        [
          `${sym} moved ~${Math.abs(ch).toFixed(1)}% in 24h.`,
          `In your wallet: about R$ ${brlFmt(impact)} (position ~R$ ${brlFmt(value)}).`,
          actionsLine("en"),
        ],
        {},
      );
    }
    case "why_moved": {
      const up = ch > 0;
      const title = `Why did ${sym} ${up ? "rise" : "fall"}?`;
      return composeBankerMessage(
        "en",
        title,
        [
          newsTitle && newsUrl ? newsHeadlineLine(newsTitle, newsSource, newsUrl) : null,
          `${sym} ${up ? "rose" : "fell"} ~${Math.abs(ch).toFixed(1)}% in 24h.`,
          why,
          walletHoldingLine("en", {
            symbol: sym,
            valueBrl: value,
            weightPct: Number(p.weightPct || 0) || undefined,
            change24hPct: Number.isFinite(ch) ? ch : null,
          }),
          newsAskLine("en"),
        ],
        { newsSource },
      );
    }
    case "related_news": {
      const weight = Number(p.weightPct || 0);
      const change24 = p.change24hPct != null ? Number(p.change24hPct) : null;
      return composeBankerMessage(
        "en",
        `News about your ${sym}`,
        [
          newsTitle && newsUrl ? newsHeadlineLine(newsTitle, newsSource, newsUrl) : null,
          why,
          walletHoldingLine("en", {
            symbol: sym,
            valueBrl: value,
            weightPct: weight > 0 ? weight : undefined,
            change24hPct: change24,
          }),
          newsAskLine("en"),
        ],
        { newsSource },
      );
    }
    case "concentration_risk":
      return composeBankerMessage(
        "en",
        `High concentration in ${sym}`,
        [
          `About ${Number(p.weightPct || 0).toFixed(0)}% of your net worth (~R$ ${brlFmt(value)}) is in ${sym}.`,
          actionsLine("en"),
        ],
        {},
      );
    case "idle_cash":
      return composeBankerMessage(
        "en",
        "Idle cash",
        [
          `About R$ ${brlFmt(Number(p.usdcBrl || 0))} sits in stablecoins unused.`,
          actionsLine("en"),
        ],
        {},
      );
    case "lending_opportunity":
      return composeBankerMessage(
        "en",
        `Idle cash could earn · ${p.lendingToken || "USDC"}`,
        [
          `~R$ ${brlFmt(Number(p.usdcBrl || 0))} is idle and ${p.lendingToken || "USDC"} lending shows ~${Number(p.lendingApyPct || 0).toFixed(1)}% APY (not guaranteed).`,
          actionsLine("en"),
        ],
        {},
      );
    case "rebalance_proposal":
      return composeBankerMessage(
        "en",
        `Rebalance idea · ${sym}`,
        [
          `${sym} is ~${Number(p.fromPct || 0).toFixed(0)}% of your portfolio.`,
          `Idea: trim toward ~${Number(p.toPct || 50).toFixed(0)}% (about R$ ${brlFmt(Number(p.deltaBrl || 0))} into USDC).`,
          actionsLine("en"),
        ],
        {},
      );
    default:
      return composeBankerMessage("en", event.title, [event.body], {});
  }
}

/** Texto WhatsApp / chat — molde limpo (sem "whaile ·", sem emoji). */
export function formatBankerMessage(event: BankerEvent, locale: "pt" | "en" = "pt"): string {
  if (locale === "en") return formatBankerMessageEn(event);

  const p = event.payload || {};
  const sym = String(p.symbol || "");
  const ch = Number(p.change24hPct);
  const impact = Number(p.impactBrl);
  const value = Number(p.valueBrl);
  const newsTitle = String(p.newsTitle || "");
  const newsUrl = String(p.newsUrl || "");
  const newsSource = String(p.newsSource || "");
  const why =
    p.headlineClear && p.whyExplanation
      ? `Por quê: ${String(p.whyExplanation)}`
      : null;

  switch (event.type) {
    case "holding_move": {
      const up = ch > 0;
      const title = `${sym} ${up ? "subiu" : "caiu"} ~${Math.abs(ch).toFixed(1)}% em 24h`;
      return composeBankerMessage(
        "pt",
        title,
        [
          `${sym} ${up ? "subiu" : "caiu"} ~${Math.abs(ch).toFixed(1)}% em 24h.`,
          `Na sua carteira: ~R$ ${brlFmt(impact)} (posição ~R$ ${brlFmt(value)}).`,
          actionsLine("pt"),
        ],
        {},
      );
    }
    case "why_moved": {
      const up = ch > 0;
      return composeBankerMessage(
        "pt",
        `Por que ${sym} ${up ? "subiu" : "caiu"}?`,
        [
          newsTitle && newsUrl ? newsHeadlineLine(newsTitle, newsSource, newsUrl) : null,
          `${sym} ${up ? "subiu" : "caiu"} ~${Math.abs(ch).toFixed(1)}% em 24h.`,
          why,
          walletHoldingLine("pt", {
            symbol: sym,
            valueBrl: value,
            weightPct: Number(p.weightPct || 0) || undefined,
            change24hPct: Number.isFinite(ch) ? ch : null,
          }),
          newsAskLine("pt"),
        ],
        { newsSource },
      );
    }
    case "related_news": {
      const weight = Number(p.weightPct || 0);
      const change24 = p.change24hPct != null ? Number(p.change24hPct) : null;
      return composeBankerMessage(
        "pt",
        `Notícia sobre o seu ${sym}`,
        [
          newsTitle && newsUrl ? newsHeadlineLine(newsTitle, newsSource, newsUrl) : null,
          why,
          walletHoldingLine("pt", {
            symbol: sym,
            valueBrl: value,
            weightPct: weight > 0 ? weight : undefined,
            change24hPct: change24,
          }),
          newsAskLine("pt"),
        ],
        { newsSource },
      );
    }
    case "concentration_risk":
      return composeBankerMessage(
        "pt",
        `Concentração alta em ${sym}`,
        [
          `Cerca de ${Number(p.weightPct || 0).toFixed(0)}% do patrimônio (~R$ ${brlFmt(value)}) está em ${sym}.`,
          actionsLine("pt"),
        ],
        {},
      );
    case "idle_cash":
      return composeBankerMessage(
        "pt",
        "Caixa parado",
        [
          `Há cerca de R$ ${brlFmt(Number(p.usdcBrl || 0))} em stablecoin ociosa.`,
          actionsLine("pt"),
        ],
        {},
      );
    case "lending_opportunity":
      return composeBankerMessage(
        "pt",
        `Caixa pode render · ${p.lendingToken || "USDC"}`,
        [
          `Há ~R$ ${brlFmt(Number(p.usdcBrl || 0))} parado e o lending de ${p.lendingToken || "USDC"} mostra APY estimado ~${Number(p.lendingApyPct || 0).toFixed(1)}% a.a. (não é garantia).`,
          actionsLine("pt"),
        ],
        {},
      );
    case "rebalance_proposal":
      return composeBankerMessage(
        "pt",
        `Proposta de rebalance · ${sym}`,
        [
          `${sym} está com ~${Number(p.fromPct || 0).toFixed(0)}% da carteira.`,
          `Ideia: reduzir para ~${Number(p.toPct || 50).toFixed(0)}% (cerca de R$ ${brlFmt(Number(p.deltaBrl || 0))} para USDC).`,
          actionsLine("pt"),
        ],
        {},
      );
    default:
      return composeBankerMessage("pt", event.title, [event.body], {});
  }
}
