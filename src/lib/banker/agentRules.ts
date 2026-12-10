/**
 * Regras puras do Whaile Banker (agente proativo).
 * Sem I/O — testável e compartilhado entre app e edge.
 */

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

export function buildHoldingMoveEvent(h: BankerHolding): BankerEvent | null {
  const ch = h.change24hPct;
  if (ch == null || !shouldAlertHoldingMove(h.valueBrl, ch)) return null;
  const impact = holdingImpactBrl(h.valueBrl, ch);
  const up = ch > 0;
  const sym = h.symbol.toUpperCase();
  return {
    type: "holding_move",
    dedupeKey: `holding_move:${sym}`,
    severity: up ? "opportunity" : "caution",
    title: `${sym} ${up ? "subiu" : "caiu"} ~${Math.abs(ch).toFixed(1)}% em 24h`,
    body:
      `Na sua carteira isso mexe cerca de **R$ ${brlFmt(impact)}** agora ` +
      `(posição ~R$ ${brlFmt(h.valueBrl)}).\n` +
      `Dado: CoinGecko (variação 24h). Isso não é ordem de compra/venda.\n` +
      (up
        ? `Se quiser, posso explicar o movimento ou montar um plano pra realizar parte do ganho.`
        : `Se quiser, posso explicar o risco ou montar um rebalance pra reduzir concentração.`),
    payload: { symbol: sym, mint: h.mint, change24hPct: ch, valueBrl: h.valueBrl, impactBrl: impact },
  };
}

export function buildConcentrationEvent(snap: BankerPortfolioSnapshot): BankerEvent | null {
  if (!(snap.totalBrl > 0) || !snap.holdings.length) return null;
  const ranked = [...snap.holdings].sort((a, b) => b.valueBrl - a.valueBrl);
  const top = ranked[0];
  const pct = (top.valueBrl / snap.totalBrl) * 100;
  if (pct < CONCENTRATION_PCT) return null;
  const sym = top.symbol.toUpperCase();
  const drop20 = top.valueBrl * 0.2;
  return {
    type: "concentration_risk",
    dedupeKey: `concentration:${sym}`,
    severity: "caution",
    title: `Carteira concentrada em ${sym}`,
    body:
      `Cerca de **${pct.toFixed(0)}%** do patrimônio (~R$ ${brlFmt(top.valueBrl)}) está em ${sym}.\n` +
      `Se ${sym} cair 20%, o impacto aproximado é **R$ ${brlFmt(drop20)}**.\n` +
      `Posso montar um rebalance sugerido pra você só revisar e assinar — nada executa sozinho.`,
    payload: { symbol: sym, weightPct: pct, valueBrl: top.valueBrl },
  };
}

export function buildIdleCashEvent(snap: BankerPortfolioSnapshot): BankerEvent | null {
  if (!(snap.usdcBrl >= IDLE_CASH_BRL)) return null;
  const apy = snap.lendingApyPct;
  const lendLine =
    apy != null && apy > 0 && snap.lendingToken
      ? `Em lending de ${snap.lendingToken} o APY estimado está perto de **${apy.toFixed(1)}% a.a.** (protocolo; não é garantia).`
      : `Uma opção comum é colocar parte em lending de stable — com riscos de protocolo.`;
  return {
    type: "idle_cash",
    dedupeKey: "idle_cash",
    severity: "opportunity",
    title: "Caixa parado na carteira",
    body:
      `Há cerca de **R$ ${brlFmt(snap.usdcBrl)}** em stablecoin ociosa.\n` +
      `${lendLine}\n` +
      `Quer que eu prepare um depósito pra você revisar?`,
    payload: { usdcBrl: snap.usdcBrl, lendingApyPct: apy, lendingToken: snap.lendingToken },
  };
}

/**
 * Rebalance simples: se o maior ativo > alvo, sugere reduzir até REBALANCE_TARGET_MAX_PCT
 * e aumentar stable/caixa com o delta.
 */
export function buildRebalanceProposal(snap: BankerPortfolioSnapshot): BankerEvent | null {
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
    title: `Proposta de rebalance · ${sym}`,
    body:
      `Olhei sua carteira: **${sym}** está com ~${fromPct.toFixed(0)}% do total.\n` +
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
): BankerEvent | null {
  const ch = h.change24hPct;
  if (ch == null || !shouldAlertHoldingMove(h.valueBrl, ch)) return null;
  if (!article.title?.trim() || !article.source?.trim() || !article.url?.startsWith("https://")) {
    return null;
  }
  const impact = holdingImpactBrl(h.valueBrl, ch);
  const up = ch > 0;
  const sym = h.symbol.toUpperCase();
  const source = truncateNewsSource(article.source.trim());
  return {
    type: "why_moved",
    dedupeKey: `why_moved:${sym}`,
    severity: up ? "opportunity" : "caution",
    title: `Por que ${sym} ${up ? "subiu" : "caiu"}?`,
    body:
      `*${sym}* moveu ~**${Math.abs(ch).toFixed(1)}%** em 24h (CoinGecko) — na sua carteira ~**R$ ${brlFmt(impact)}**.\n` +
      `Notícia: “${article.title.trim()}” — [${source}](${article.url})\n` +
      `Isso ajuda a contextualizar o movimento; não é ordem de compra/venda.`,
    payload: {
      symbol: sym,
      change24hPct: ch,
      valueBrl: h.valueBrl,
      impactBrl: impact,
      newsTitle: article.title,
      newsUrl: article.url,
      newsSource: article.source,
    },
  };
}

/** Notícia cruzada só se o ativo pesa na carteira (≥ R$ limiar), mesmo sem move extremo. */
export function buildRelatedNewsEvent(
  h: BankerHolding,
  article: BankerNewsArticle,
  totalBrl: number,
): BankerEvent | null {
  if (!(h.valueBrl >= MOVE_BRL_THRESHOLD) || !(totalBrl > 0)) return null;
  if (!article.title?.trim() || !article.source?.trim() || !article.url?.startsWith("https://")) {
    return null;
  }
  const weight = (h.valueBrl / totalBrl) * 100;
  if (weight < 5) return null;
  const sym = h.symbol.toUpperCase();
  const source = truncateNewsSource(article.source.trim());
  return {
    type: "related_news",
    dedupeKey: `related_news:${sym}`,
    severity: "info",
    title: `Notícia que toca seu ${sym}`,
    body:
      `Você tem ~**R$ ${brlFmt(h.valueBrl)}** em **${sym}** (~${weight.toFixed(0)}% da carteira).\n` +
      `Saiu: “${article.title.trim()}” — [${source}](${article.url})\n` +
      `Quer que eu resuma o impacto possível na sua posição?`,
    payload: {
      symbol: sym,
      valueBrl: h.valueBrl,
      newsTitle: article.title,
      newsUrl: article.url,
      newsSource: article.source,
    },
  };
}

export function buildLendingOpportunityEvent(snap: BankerPortfolioSnapshot): BankerEvent | null {
  if (!(snap.usdcBrl >= IDLE_CASH_BRL)) return null;
  const apy = snap.lendingApyPct;
  if (apy == null || !(apy > 0) || !snap.lendingToken) return null;
  return {
    type: "lending_opportunity",
    dedupeKey: "lending_opportunity",
    severity: "opportunity",
    title: `Caixa pode render · ${snap.lendingToken}`,
    body:
      `Há ~**R$ ${brlFmt(snap.usdcBrl)}** parado e o lending de **${snap.lendingToken}** mostra APY estimado ~**${apy.toFixed(1)}% a.a.**\n` +
      `APY muda com o protocolo e não é garantia. Posso montar o depósito pra você só assinar.`,
    payload: { usdcBrl: snap.usdcBrl, lendingApyPct: apy, lendingToken: snap.lendingToken },
  };
}

/** Gera o pacote de eventos a partir do snapshot (ordem: move → concentração → caixa → rebalance). */
export function evaluateBankerPortfolio(snap: BankerPortfolioSnapshot): BankerEvent[] {
  const events: BankerEvent[] = [];
  for (const h of snap.holdings) {
    const move = buildHoldingMoveEvent(h);
    if (move) events.push(move);
  }
  const conc = buildConcentrationEvent(snap);
  if (conc) events.push(conc);
  const lendOpp = buildLendingOpportunityEvent(snap);
  if (lendOpp) events.push(lendOpp);
  else {
    const idle = buildIdleCashEvent(snap);
    if (idle) events.push(idle);
  }
  const reb = buildRebalanceProposal(snap);
  if (reb) events.push(reb);
  return events;
}

function formatBankerMessageEn(event: BankerEvent): string {
  const p = event.payload || {};
  const sym = String(p.symbol || "");
  const ch = Number(p.change24hPct);
  const impact = Number(p.impactBrl);
  const value = Number(p.valueBrl);
  const newsTitle = String(p.newsTitle || "");
  const newsUrl = String(p.newsUrl || "");
  const newsSource = String(p.newsSource || "source");
  let title = event.title;
  let body = event.body;
  switch (event.type) {
    case "holding_move": {
      const up = ch > 0;
      title = `${sym} ${up ? "up" : "down"} ~${Math.abs(ch).toFixed(1)}% in 24h`;
      body =
        `In your wallet that moves about **R$ ${brlFmt(impact)}** now ` +
        `(position ~R$ ${brlFmt(value)}).\n` +
        `Source: CoinGecko (24h change). This is not a buy/sell order.`;
      break;
    }
    case "why_moved": {
      const up = ch > 0;
      const source = truncateNewsSource(newsSource);
      title = `Why did ${sym} ${up ? "rise" : "fall"}?`;
      body =
        `*${sym}* moved ~**${Math.abs(ch).toFixed(1)}%** in 24h (CoinGecko) — about **R$ ${brlFmt(impact)}** in your position.\n` +
        `Related news: “${newsTitle}” — [${source}](${newsUrl})\n` +
        `Context only — not a trade instruction.`;
      break;
    }
    case "related_news": {
      const source = truncateNewsSource(newsSource);
      title = `News touching your ${sym}`;
      body =
        `You hold ~**R$ ${brlFmt(value)}** in **${sym}**.\n` +
        `Headline: “${newsTitle}” — [${source}](${newsUrl})\n` +
        `Want a short take on possible impact?`;
      break;
    }
    case "concentration_risk":
      title = `Portfolio concentrated in ${sym}`;
      body =
        `About **${Number(p.weightPct || 0).toFixed(0)}%** of your net worth (~R$ ${brlFmt(value)}) is in ${sym}.\n` +
        `I can draft a rebalance for you to review and sign — nothing runs alone.`;
      break;
    case "idle_cash":
      title = "Idle cash in your wallet";
      body =
        `About **R$ ${brlFmt(Number(p.usdcBrl || 0))}** sits in stablecoins unused.\n` +
        `Want me to prepare a lending deposit for you to review?`;
      break;
    case "lending_opportunity":
      title = `Idle cash could earn · ${p.lendingToken || "USDC"}`;
      body =
        `~**R$ ${brlFmt(Number(p.usdcBrl || 0))}** is idle and ${p.lendingToken || "USDC"} lending shows ~**${Number(p.lendingApyPct || 0).toFixed(1)}% APY**.\n` +
        `APY changes and is not guaranteed. I can prepare a deposit for you to sign.`;
      break;
    case "rebalance_proposal":
      title = `Rebalance proposal · ${sym}`;
      body =
        `*${sym}* is ~${Number(p.fromPct || 0).toFixed(0)}% of your portfolio.\n` +
        `Suggestion: trim toward ~${Number(p.toPct || 50).toFixed(0)}% (move about **R$ ${brlFmt(Number(p.deltaBrl || 0))}** into USDC).\n` +
        `If you want, I open the swap confirmation for you to review and sign.`;
      break;
    default:
      break;
  }
  const sourceLine =
    event.type === "why_moved" || event.type === "related_news"
      ? "_Price: CoinGecko · news: cited source. Not investment advice._"
      : "_Market data: CoinGecko. Not investment advice._";
  return `*whaile · ${title}*\n\n${body.replace(/\*\*/g, "*")}\n\n${sourceLine}`;
}

/** Texto WhatsApp / chat com atribuição e disclaimer (sem emoji). */
export function formatBankerMessage(event: BankerEvent, locale: "pt" | "en" = "pt"): string {
  if (locale === "en") return formatBankerMessageEn(event);
  const sourceLine =
    event.type === "why_moved" || event.type === "related_news"
      ? "_Preço: CoinGecko · notícia: fonte citada. Isso não é recomendação de investimento._"
      : "_Dados de mercado: CoinGecko. Isso não é recomendação de investimento._";
  return (
    `*whaile · ${event.title}*\n\n` +
    event.body.replace(/\*\*/g, "*") +
    `\n\n${sourceLine}`
  );
}
