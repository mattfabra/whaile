/**
 * Private banker proativo via WhatsApp (Z-API).
 * Elegível: WhatsApp conectado + consentimento explícito
 * (whatsapp_messages_consent_at, via Termos/chat) e sem opt-out ("parar").
 * Limites: 1 mensagem/dia + 1 resumo semanal por número (não por user_id);
 * não repete o mesmo tópico em 7 dias; só entre 8h–21h (America/Sao_Paulo).
 * Envio marcado apenas após OK de send-whatsapp. Sem lembrete de IR.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { requireMachineCaller, rateLimit } from "../_shared/guard.ts";
import { fetchUsdBrlRate } from "../_shared/fx.ts";
import { buildServerSnapshot } from "../_shared/alfred/serverSnapshot.ts";
import {
  fetchJupiterUsdPrices,
  fetchSimplePrices,
  fetchSolanaTokenPrices,
} from "../_shared/coingeckoPro.ts";
import {
  explainNewsImpact,
  getRankedNewsForHolding,
  type RankedHeadline,
} from "../_shared/news-impact/index.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DISCLAIMER = "\nIsso não é recomendação de investimento.";
const STOP_HINT = "\nPara parar estes avisos, responda *parar*.";
const ACTIONS =
  "O que você pode fazer: ficar na posição · revisar · pedir rebalance pra assinar — nada roda sozinho.";
const NEWS_ASK =
  "Quer entender melhor? Pergunte para a whaile IA. Nada é feito sem a sua confirmação.";

function truncateNewsSource(source: string, max = 28): string {
  const clean = String(source || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

function isClearNewsHeadline(title: string): boolean {
  const t = String(title || "").replace(/\s+/g, " ").trim();
  if (t.length < 28 || t.length > 160) return false;
  const words = t.split(" ").filter((w) => /[A-Za-zÀ-ÿ]{3,}/.test(w));
  if (words.length < 4) return false;
  if (/^[A-Z0-9\s\-_|]+$/.test(t) && t === t.toUpperCase()) return false;
  return true;
}

function closeMessage(extraFonte?: string | null, opts?: { news?: boolean }): string {
  const fonte = extraFonte
    ? `\nfonte: CoinGecko (preço) · ${truncateNewsSource(extraFonte)} (notícia)`
    : "\nfonte: CoinGecko (preço)";
  const action = opts?.news ? NEWS_ASK : ACTIONS;
  return `\n\n${action}${fonte}${DISCLAIMER}${STOP_HINT}`;
}

function brtParts(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    hour: "numeric",
    minute: "numeric",
    weekday: "short",
    hour12: false,
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return {
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    weekday: get("weekday"), // Sun Mon ...
  };
}

function withinQuietHours(hour: number) {
  return hour < 8 || hour >= 21;
}

function brl(n: number) {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function sendWhatsApp(
  phone: string,
  message: string,
  userId: string,
  walletAddress: string | null,
): Promise<boolean> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/send-whatsapp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
        "x-internal-secret": Deno.env.get("INTERNAL_SECRET") ?? "",
      },
      body: JSON.stringify({
        phone,
        message,
        type: "banker_proactive",
        userId,
        walletAddress,
      }),
    });
    if (!res.ok) console.error("[banker-proactive] send-whatsapp falhou:", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("[banker-proactive] send erro:", e);
    return false;
  }
}

async function fetchFearGreed(): Promise<number | null> {
  try {
    const res = await fetch("https://api.alternative.me/fng/?limit=1");
    if (!res.ok) return null;
    const json = await res.json();
    const v = Number(json?.data?.[0]?.value);
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

type Topic =
  | "weekly_summary"
  | "concentration"
  | "usdbrl"
  | "fear_greed"
  | "idle_cash"
  | "portfolio_milestone"
  | "lending_rate"
  | "education"
  | "holding_move"
  | "rebalance_proposal"
  | "why_moved"
  | "related_news";

const SYMBOL_TO_CG: Record<string, string> = {
  SOL: "solana",
  BTC: "bitcoin",
  WBTC: "wrapped-bitcoin",
  CBBTC: "coinbase-wrapped-btc",
  ETH: "ethereum",
  HYPE: "hyperliquid",
  JITO: "jito-governance-token",
  JTO: "jito-governance-token",
  JITOSOL: "jito-staked-sol",
  BSOL: "blazestake-staked-sol",
  MSOL: "msol",
  JUP: "jupiter-exchange-solana",
  RAY: "raydium",
  PYTH: "pyth-network",
  BONK: "bonk",
  WIF: "dogwifcoin",
  ZEC: "zcash",
  // xStocks (Backed) — CG ids when available; Jupiter fallback used if missing
  NVDAX: "nvidia",
  TSLAX: "tesla",
  AAPLX: "apple",
  MSFTX: "microsoft",
  GOOGLX: "alphabet",
  METAX: "meta",
  AMZNX: "amazon",
  COINX: "coinbase",
  MSTRX: "microstrategy",
  SPYX: "spdr-s-p-500-etf-trust",
  NFLXX: "netflix",
  AVGOX: "broadcom",
  AMDX: "amd",
};

async function fetchRankedHoldingNews(
  // deno-lint-ignore no-explicit-any
  admin: any,
  symbol: string,
  lang: "pt" | "en",
  holding: { valueBrl: number; change24hPct?: number | null; weightPct?: number | null },
): Promise<{
  news: { title: string; source: string; url: string } | null;
  headlines: RankedHeadline[];
  explain: string | null;
}> {
  try {
    const headlines = await getRankedNewsForHolding({
      symbol,
      lang,
      limit: 5,
      supabase: admin,
    });
    const want = symbol.trim().toUpperCase();
    const top = headlines.find((h) => (h.matchedSymbol || "").toUpperCase() === want) || headlines[0];
    if (!top?.title || !top.url?.startsWith("https://")) {
      return { news: null, headlines: [], explain: null };
    }
    // Hard gate: never attribute a headline to a holding it did not cite.
    if ((top.matchedSymbol || "").toUpperCase() !== want) {
      return { news: null, headlines: [], explain: null };
    }
    const news = {
      title: top.title,
      source: truncateNewsSource(top.source || (lang === "en" ? "news" : "notícia")),
      url: top.url,
    };
    const explained = await explainNewsImpact({
      holding: {
        symbol,
        valueBrl: holding.valueBrl,
        change24hPct: holding.change24hPct,
        weightPct: holding.weightPct,
      },
      headlines,
      lang,
    });
    return { news, headlines, explain: explained.text };
  } catch (e) {
    console.warn("[banker-proactive] ranked news fail", e);
    return { news: null, headlines: [], explain: null };
  }
}

function pickDailyTopic(seed: string, available: Topic[]): Topic | null {
  if (!available.length) return null;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return available[h % available.length];
}

function normalizePhone(phone: string | null | undefined): string {
  return String(phone || "").replace(/\D/g, "");
}

/** Um perfil por telefone: prefere quem tem carteira + consentimento mais recente. */
function dedupeProfilesByPhone<T extends {
  user_id: string;
  whatsapp_number: string | null;
  wallet_address?: string | null;
  whatsapp_messages_consent_at?: string | null;
}>(rows: T[]): T[] {
  const best = new Map<string, T>();
  for (const row of rows) {
    const phone = normalizePhone(row.whatsapp_number);
    if (!phone) continue;
    const prev = best.get(phone);
    if (!prev) {
      best.set(phone, row);
      continue;
    }
    const score = (p: T) =>
      (p.wallet_address ? 2 : 0) + (p.whatsapp_messages_consent_at ? 1 : 0);
    if (score(row) > score(prev)) best.set(phone, row);
  }
  return [...best.values()];
}

const DISCLAIMER_EN = "\nThis is not investment advice.";
const STOP_HINT_EN = "\nReply *stop* to unsubscribe from these alerts.";
const ACTIONS_EN =
  "What you can do: hold · review · ask for a rebalance to sign — nothing runs alone.";
const NEWS_ASK_EN =
  "Want to understand better? Ask whaile AI. Nothing happens without your confirmation.";

function closeMessageEn(extraFonte?: string | null, opts?: { news?: boolean }): string {
  const fonte = extraFonte
    ? `\nsource: CoinGecko (price) · ${truncateNewsSource(extraFonte)} (news)`
    : "\nsource: CoinGecko (price)";
  const action = opts?.news ? NEWS_ASK_EN : ACTIONS_EN;
  return `\n\n${action}${fonte}${DISCLAIMER_EN}${STOP_HINT_EN}`;
}

// deno-lint-ignore no-explicit-any
function buildMessageEn(topic: Topic, ctx: any): string | null {
  const name = ctx.name || "there";
  if (topic === "holding_move") {
    const m = ctx.holdingMove;
    if (!m?.symbol || !(Math.abs(m.change24hPct) >= 5) || !(m.impactBrl >= 15)) return null;
    const up = m.change24hPct > 0;
    return (
      `*${m.symbol} ${up ? "rose" : "fell"} ~${Math.abs(m.change24hPct).toFixed(1)}% in 24h*\n\n` +
      `${m.symbol} ${up ? "rose" : "fell"} ~${Math.abs(m.change24hPct).toFixed(1)}% in 24h.\n\n` +
      `In your portfolio: ~R$ ${brl(m.impactBrl)} (position ~R$ ${brl(m.valueBrl)}).` +
      closeMessageEn()
    );
  }
  if (topic === "why_moved") {
    const m = ctx.holdingMove;
    const n = ctx.news;
    if (!m?.symbol || !n?.title || !n?.url || !String(n.url).startsWith("https://")) return null;
    if (!(Math.abs(m.change24hPct) >= 5) || !(m.impactBrl >= 15)) return null;
    const up = m.change24hPct > 0;
    const clear = isClearNewsHeadline(n.title);
    const src = truncateNewsSource(n.source || "source");
    const weight = Number(ctx.newsWeightPct || 0);
    const lines = [
      `*Why did ${m.symbol} ${up ? "rise" : "fall"}?*`,
      "",
      `${n.title} — ${src}`,
      n.url,
      "",
      `${m.symbol} ${up ? "rose" : "fell"} ~${Math.abs(m.change24hPct).toFixed(1)}% in 24h.`,
    ];
    if (clear && ctx.newsExplain) {
      lines.push("", `Why: ${String(ctx.newsExplain)}`);
    }
    lines.push(
      "",
      `In your wallet: R$ ${brl(m.valueBrl)} in ${m.symbol}${weight > 0 ? ` (${Math.round(weight)}% of net worth)` : ""}. Last 24h: ${up ? "+" : ""}${Number(m.change24hPct).toFixed(1)}%.`,
    );
    return lines.join("\n") + closeMessageEn(n.source || src, { news: true });
  }
  if (topic === "related_news") {
    const n = ctx.news;
    const sym = ctx.newsSymbol;
    const valueBrl = Number(ctx.newsValueBrl || 0);
    const weight = Number(ctx.newsWeightPct || 0);
    const ch = ctx.newsChange24hPct != null ? Number(ctx.newsChange24hPct) : null;
    if (!sym || !n?.title || !n?.url || !String(n.url).startsWith("https://") || !(valueBrl >= 15)) return null;
    const clear = isClearNewsHeadline(n.title);
    const src = truncateNewsSource(n.source || "source");
    const lines = [
      `*News about your ${sym}*`,
      "",
      `${n.title} — ${src}`,
      n.url,
    ];
    if (clear && ctx.newsExplain) {
      lines.push("", `Why: ${String(ctx.newsExplain)}`);
    }
    const chPart =
      ch != null && Number.isFinite(ch)
        ? ` Last 24h: ${ch > 0 ? "+" : ""}${ch.toFixed(1)}%.`
        : "";
    lines.push(
      "",
      `In your wallet: R$ ${brl(valueBrl)} in ${sym}${weight > 0 ? ` (${Math.round(weight)}% of net worth)` : ""}.${chPart}`,
    );
    return lines.join("\n") + closeMessageEn(n.source || src, { news: true });
  }
  if (topic === "rebalance_proposal") {
    const r = ctx.rebalance;
    if (!r?.symbol || !(r.deltaBrl >= 15) || !(r.fromPct >= 60)) return null;
    return (
      `*Rebalance idea · ${r.symbol}*\n\n` +
      `${r.symbol} is ~${Math.round(r.fromPct)}% of your portfolio.\n\n` +
      `Idea: trim toward ~50% (about R$ ${brl(r.deltaBrl)} into USDC).` +
      closeMessageEn()
    );
  }
  if (topic === "concentration") {
    const top = ctx.topHolding;
    if (!top?.symbol || !(top.pct >= 40)) return null;
    return (
      `*High concentration in ${top.symbol}*\n\n` +
      `About ${Math.round(top.pct)}% of what shows in the wallet is in ${top.symbol}.` +
      closeMessageEn()
    );
  }
  if (topic === "idle_cash") {
    const cash = ctx.usdcBrl;
    if (!(cash >= 50)) return null;
    return (
      `*Idle cash*\n\n` +
      `About R$ ${brl(cash)} sits idle in stablecoins.` +
      closeMessageEn()
    );
  }
  if (topic === "education") {
    return (
      `*Reminder*\n\n` +
      `${name}, on Whaile every trade only runs after you sign.\n\n` +
      `The AI informs and prepares — you decide.` +
      closeMessageEn()
    );
  }
  if (topic === "weekly_summary") {
    const total = ctx.totalBrl;
    if (!(typeof total === "number" && Number.isFinite(total) && total > 0)) return null;
    return (
      `*Weekly summary*\n\n` +
      `Hi, ${name}. Your wallet is around R$ ${brl(total)} right now.\n\n` +
      `Snapshot of the moment — the value moves up and down all the time.` +
      closeMessageEn()
    );
  }
  if (topic === "usdbrl") {
    const rate = ctx.usdBrl;
    if (!(rate > 0)) return null;
    return (
      `*Dollar*\n\n` +
      `USDBRL is around R$ ${brl(rate)} now.\n\n` +
      `A higher dollar usually lifts BRL values of USD-quoted assets; a lower dollar does the opposite.` +
      closeMessageEn()
    );
  }
  if (topic === "fear_greed") {
    const fg = ctx.fearGreed;
    if (fg == null) return null;
    if (fg > 25 && fg < 75) return null;
    if (fg <= 25) {
      return (
        `*Fear & Greed*\n\n` +
        `The index is at ${fg} (extreme fear).\n\n` +
        `Sentiment gauge (0 = panic, 100 = euphoria) — not a buy/sell order.` +
        closeMessageEn()
      );
    }
    return (
      `*Fear & Greed*\n\n` +
      `The index is at ${fg} (extreme greed).\n\n` +
      `Sentiment gauge (0 = panic, 100 = euphoria) — use it to review risk, not to “sell everything”.` +
      closeMessageEn()
    );
  }
  if (topic === "portfolio_milestone") {
    const total = ctx.totalBrl;
    if (!(total >= 1000)) return null;
    return (
      `*Portfolio milestone*\n\n` +
      `${name}, your wallet is around R$ ${brl(total)} on the current reading.` +
      closeMessageEn()
    );
  }
  if (topic === "lending_rate") {
    const lend = ctx.lending;
    if (!lend?.token || !(lend.apy > 0)) return null;
    return (
      `*Yield · ${lend.token}*\n\n` +
      `Your ${lend.token} lending position shows estimated APY near ${lend.apy.toFixed(1)}% a.a. (not guaranteed).` +
      closeMessageEn()
    );
  }
  return null;
}

// deno-lint-ignore no-explicit-any
function buildMessage(topic: Topic, ctx: any): string | null {
  if (ctx.lang === "en") {
    const en = buildMessageEn(topic, ctx);
    if (en) return en;
  }
  const name = ctx.name || "você";

  if (topic === "weekly_summary") {
    const total = ctx.totalBrl;
    if (!(typeof total === "number" && Number.isFinite(total) && total > 0)) return null;
    return (
      `*Resumo da semana*\n\n` +
      `Oi, ${name}. Sua carteira está em torno de R$ ${brl(total)} agora.\n\n` +
      `Foto do momento — o valor sobe e desce o tempo todo.` +
      closeMessage()
    );
  }
  if (topic === "concentration") {
    const top = ctx.topHolding;
    if (!top?.symbol || !(top.pct >= 40)) return null;
    return (
      `*Concentração alta em ${top.symbol}*\n\n` +
      `Cerca de ${Math.round(top.pct)}% do que aparece na carteira está em ${top.symbol}.` +
      closeMessage()
    );
  }
  if (topic === "usdbrl") {
    const rate = ctx.usdBrl;
    if (!(rate > 0)) return null;
    return (
      `*Dólar*\n\n` +
      `O USDBRL está em torno de R$ ${brl(rate)} agora.\n\n` +
      `Dólar mais alto costuma aumentar o valor em reais de ativos cotados em USD; dólar mais baixo faz o contrário.` +
      closeMessage()
    );
  }
  if (topic === "fear_greed") {
    const fg = ctx.fearGreed;
    if (fg == null) return null;
    if (fg > 25 && fg < 75) return null;
    if (fg <= 25) {
      return (
        `*Fear & Greed*\n\n` +
        `O índice está em ${fg} (medo extremo).\n\n` +
        `Termômetro de sentimento (0 = pânico, 100 = euforia) — não é ordem de compra/venda.` +
        closeMessage()
      );
    }
    return (
      `*Fear & Greed*\n\n` +
      `O índice está em ${fg} (ganância extrema).\n\n` +
      `Termômetro de sentimento (0 = pânico, 100 = euforia) — serve pra revisar risco, não pra “sair vendendo tudo”.` +
      closeMessage()
    );
  }
  if (topic === "idle_cash") {
    const cash = ctx.usdcBrl;
    if (!(cash >= 50)) return null;
    return (
      `*Caixa parado*\n\n` +
      `Há cerca de R$ ${brl(cash)} em stablecoin ociosa.` +
      closeMessage()
    );
  }
  if (topic === "portfolio_milestone") {
    const total = ctx.totalBrl;
    if (!(total >= 1000)) return null;
    return (
      `*Marco da carteira*\n\n` +
      `${name}, sua carteira está em torno de R$ ${brl(total)} na leitura atual.` +
      closeMessage()
    );
  }
  if (topic === "lending_rate") {
    const lend = ctx.lending;
    if (!lend?.token || !(lend.apy > 0)) return null;
    return (
      `*Rendimento · ${lend.token}*\n\n` +
      `Sua posição de emprestar em ${lend.token} mostra APY estimado perto de ${lend.apy.toFixed(1)}% a.a. (não é garantia).` +
      closeMessage()
    );
  }
  if (topic === "education") {
    return (
      `*Lembrete*\n\n` +
      `${name}, na Whaile cada operação só roda depois da sua assinatura.\n\n` +
      `A IA informa e prepara — você decide.` +
      closeMessage()
    );
  }
  if (topic === "holding_move") {
    const m = ctx.holdingMove;
    if (!m?.symbol || !(Math.abs(m.change24hPct) >= 5) || !(m.impactBrl >= 15)) return null;
    const up = m.change24hPct > 0;
    const sym = m.symbol;
    return (
      `*${sym} ${up ? "subiu" : "caiu"} ~${Math.abs(m.change24hPct).toFixed(1)}% em 24h*\n\n` +
      `${sym} ${up ? "subiu" : "caiu"} ~${Math.abs(m.change24hPct).toFixed(1)}% em 24h.\n\n` +
      `Na sua carteira: ~R$ ${brl(m.impactBrl)} (posição ~R$ ${brl(m.valueBrl)}).` +
      closeMessage()
    );
  }
  if (topic === "rebalance_proposal") {
    const r = ctx.rebalance;
    if (!r?.symbol || !(r.deltaBrl >= 15) || !(r.fromPct >= 60)) return null;
    return (
      `*Proposta de rebalance · ${r.symbol}*\n\n` +
      `${r.symbol} está com ~${Math.round(r.fromPct)}% da carteira.\n\n` +
      `Ideia: reduzir para ~50% (cerca de R$ ${brl(r.deltaBrl)} para USDC).` +
      closeMessage()
    );
  }
  if (topic === "why_moved") {
    const m = ctx.holdingMove;
    const n = ctx.news;
    if (!m?.symbol || !n?.title || !n?.url || !String(n.url).startsWith("https://")) return null;
    if (!(Math.abs(m.change24hPct) >= 5) || !(m.impactBrl >= 15)) return null;
    const up = m.change24hPct > 0;
    const clear = isClearNewsHeadline(n.title);
    const src = truncateNewsSource(n.source || "fonte");
    const weight = Number(ctx.newsWeightPct || 0);
    const lines = [
      `*Por que ${m.symbol} ${up ? "subiu" : "caiu"}?*`,
      "",
      `${n.title} — ${src}`,
      n.url,
      "",
      `${m.symbol} ${up ? "subiu" : "caiu"} ~${Math.abs(m.change24hPct).toFixed(1)}% em 24h.`,
    ];
    if (clear && ctx.newsExplain) {
      lines.push("", `Por quê: ${String(ctx.newsExplain)}`);
    }
    lines.push(
      "",
      `Na sua carteira: R$ ${brl(m.valueBrl)} em ${m.symbol}${weight > 0 ? ` (${Math.round(weight)}% do patrimônio)` : ""}. Últimas 24h: ${up ? "+" : ""}${Number(m.change24hPct).toFixed(1)}%.`,
    );
    return lines.join("\n") + closeMessage(n.source || src, { news: true });
  }
  if (topic === "related_news") {
    const n = ctx.news;
    const sym = ctx.newsSymbol;
    const valueBrl = Number(ctx.newsValueBrl || 0);
    const weight = Number(ctx.newsWeightPct || 0);
    const ch = ctx.newsChange24hPct != null ? Number(ctx.newsChange24hPct) : null;
    if (!sym || !n?.title || !n?.url || !String(n.url).startsWith("https://") || !(valueBrl >= 15)) return null;
    const clear = isClearNewsHeadline(n.title);
    const src = truncateNewsSource(n.source || "fonte");
    const lines = [
      `*Notícia sobre o seu ${sym}*`,
      "",
      `${n.title} — ${src}`,
      n.url,
    ];
    if (clear && ctx.newsExplain) {
      lines.push("", `Por quê: ${String(ctx.newsExplain)}`);
    }
    const chPart =
      ch != null && Number.isFinite(ch)
        ? ` Últimas 24h: ${ch > 0 ? "+" : ""}${ch.toFixed(1)}%.`
        : "";
    lines.push(
      "",
      `Na sua carteira: R$ ${brl(valueBrl)} em ${sym}${weight > 0 ? ` (${Math.round(weight)}% do patrimônio)` : ""}.${chPart}`,
    );
    return lines.join("\n") + closeMessage(n.source || src, { news: true });
  }
  return null;
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Cron do Dashboard usa Bearer anon (como morning-call); máquina usa x-cron-secret.
    const machine = requireMachineCaller(req, corsHeaders);
    if (machine) {
      const guard = rateLimit(req, corsHeaders, { name: "banker-proactive", limit: 6, windowMs: 300_000 });
      if (guard) return guard;
    }

    // Modo teste: { "testPhone": "5511...", "force": true, "topic": "fear_greed" }
    // Sem testPhone o cron segue normal — não dispara broadcast ao só redeployar.
    let body: { testPhone?: string; force?: boolean; topic?: string } = {};
    try {
      if (req.method === "POST") body = await req.json().catch(() => ({}));
    } catch {
      body = {};
    }
    const testPhone = normalizePhone(body.testPhone);
    const forceTest = !!testPhone && body.force === true;
    const forcedTopic = body.topic && [
      "weekly_summary", "concentration", "usdbrl", "fear_greed",
      "idle_cash", "portfolio_milestone", "lending_rate", "education",
      "holding_move", "rebalance_proposal", "why_moved", "related_news",
    ].includes(body.topic)
      ? (body.topic as Topic)
      : null;

    const { hour, weekday } = brtParts();
    if (withinQuietHours(hour) && !forceTest) {
      return new Response(JSON.stringify({ skipped: "quiet_hours", hour }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
    );

    const { data: profileRows, error } = await admin
      .from("profiles")
      .select(
        "user_id, display_name, username, wallet_address, whatsapp_number, whatsapp_messages_consent_at, whatsapp_messages_opted_out_at, preferred_language, financial_agent_enabled",
      )
      .not("whatsapp_number", "is", null)
      .not("whatsapp_messages_consent_at", "is", null)
      .is("whatsapp_messages_opted_out_at", null)
      .neq("financial_agent_enabled", false)
      .limit(400);

    if (error) throw error;
    let profiles = dedupeProfilesByPhone(profileRows || []);
    if (testPhone) {
      profiles = profiles.filter((p) => normalizePhone(p.whatsapp_number) === testPhone);
    }
    if (!profiles.length) {
      return new Response(JSON.stringify({
        sent: 0,
        reason: testPhone ? "test_phone_not_found" : "no_consenting_users",
        testPhone: testPhone || undefined,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const usdBrl = await fetchUsdBrlRate().catch(() => null);
    const fearGreed = await fetchFearGreed();
    const dayKey = new Date().toISOString().slice(0, 10);
    const isSunday = weekday === "Sun";
    let sent = 0;
    const details: Array<{ userId: string; kind: string; topic: string; phone: string }> = [];
    const phonesSentThisRun = new Set<string>();

    for (const profile of profiles) {
      const phone = normalizePhone(profile.whatsapp_number);
      if (!phone) continue;
      if (!profile.whatsapp_messages_consent_at) continue;
      if (profile.whatsapp_messages_opted_out_at) continue;
      // Mesmo número nunca recebe mais de uma mensagem nesta execução.
      if (phonesSentThisRun.has(phone)) continue;

      const sinceDay = new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString();
      const sinceTopic = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      // Dedup por telefone (não só user_id): perfis duplicados compartilham o WhatsApp.
      const { data: recentByPhone } = await admin
        .from("banker_proactive_sends")
        .select("id, kind, topic, sent_at")
        .eq("phone", phone)
        .gte("sent_at", sinceTopic)
        .order("sent_at", { ascending: false })
        .limit(30);

      const recent = recentByPhone || [];
      const hadDaily = recent.some((r: { kind: string; sent_at: string }) =>
        r.kind === "daily" && r.sent_at >= sinceDay
      );
      const hadWeekly = recent.some((r: { kind: string; sent_at: string }) =>
        r.kind === "weekly" && r.sent_at >= sinceDay
      );
      const recentTopics = new Set(
        recent
          .filter((r: { kind: string }) => r.kind === "daily")
          .map((r: { topic: string }) => r.topic)
          .filter(Boolean),
      );

      // deno-lint-ignore no-explicit-any
      let snapshot: any = null;
      try {
        snapshot = profile.wallet_address
          ? await buildServerSnapshot(admin, profile.wallet_address)
          : null;
      } catch (e) {
        console.warn("[banker-proactive] snapshot", profile.user_id, e);
      }

      const holdings = Array.isArray(snapshot?.tokens) ? snapshot.tokens : [];
      const totalBrl = Number(snapshot?.totalValueBrl ?? snapshot?.portfolioValueBrl ?? 0);
      let top: { symbol: string; pct: number } | null = null;
      if (totalBrl > 0 && holdings.length) {
        for (const t of holdings) {
          const v = Number(t.valueBrl ?? t.currentBrl ?? 0);
          if (!(v > 0)) continue;
          const pct = (v / totalBrl) * 100;
          if (!top || pct > top.pct) top = { symbol: String(t.symbol || "?"), pct };
        }
      }
      const usdc = holdings.find((t: { symbol?: string }) => String(t.symbol || "").toUpperCase() === "USDC");
      const usdcBrl = Number(usdc?.valueBrl ?? usdc?.currentBrl ?? 0);
      const lending = Array.isArray(snapshot?.lendingPositions) ? snapshot.lendingPositions[0] : null;

      // Movimento 24h: CoinGecko id → mint (token_price/solana) → Jupiter (usd only).
      let holdingMove: {
        symbol: string;
        change24hPct: number;
        valueBrl: number;
        impactBrl: number;
      } | null = null;
      try {
        const ranked = holdings
          .map((t: {
            symbol?: string;
            mint?: string;
            valueBrl?: number;
            currentBrl?: number;
          }) => ({
            symbol: String(t.symbol || "").toUpperCase(),
            mint: typeof t.mint === "string" ? t.mint.trim() : "",
            valueBrl: Number(t.valueBrl ?? t.currentBrl ?? 0),
          }))
          .filter((t: { symbol: string; mint: string; valueBrl: number }) =>
            t.valueBrl >= 15 && (SYMBOL_TO_CG[t.symbol] || t.mint)
          )
          .sort((a: { valueBrl: number }, b: { valueBrl: number }) => b.valueBrl - a.valueBrl)
          .slice(0, 8);
        if (ranked.length) {
          const ids = ranked
            .map((t: { symbol: string }) => SYMBOL_TO_CG[t.symbol])
            .filter(Boolean) as string[];
          const prices = ids.length ? await fetchSimplePrices(ids) : {};
          const needMint = ranked
            .filter((h: { symbol: string; mint: string }) => {
              const id = SYMBOL_TO_CG[h.symbol];
              return h.mint && (!id || !Number.isFinite(Number(prices[id]?.usd_24h_change)));
            })
            .map((h: { mint: string }) => h.mint);
          const byMint = needMint.length ? await fetchSolanaTokenPrices(needMint) : {};
          const stillNeed = needMint.filter((m) => !Number.isFinite(Number(byMint[m]?.usd)));
          const jup = stillNeed.length ? await fetchJupiterUsdPrices(stillNeed) : {};

          for (const h of ranked) {
            const id = SYMBOL_TO_CG[h.symbol];
            let ch = id != null ? Number(prices[id]?.usd_24h_change) : NaN;
            if (!Number.isFinite(ch) && h.mint) {
              ch = Number(byMint[h.mint]?.usd_24h_change);
            }
            // Jupiter has spot only — skip move alerts without a real 24h change.
            if (!Number.isFinite(ch) && h.mint && jup[h.mint]) continue;
            if (!Number.isFinite(ch) || Math.abs(ch) < 5) continue;
            const impact = Math.abs((h.valueBrl * ch) / (100 + ch));
            if (impact < 15) continue;
            if (!holdingMove || impact > holdingMove.impactBrl) {
              holdingMove = { symbol: h.symbol, change24hPct: ch, valueBrl: h.valueBrl, impactBrl: impact };
            }
          }
        }
      } catch (e) {
        console.warn("[banker-proactive] coingecko move", e);
      }

      const rebalance =
        top && top.pct >= 60 && totalBrl > 0
          ? {
              symbol: top.symbol,
              fromPct: top.pct,
              deltaBrl: Math.max(0, (top.pct / 100) * totalBrl - 0.5 * totalBrl),
            }
          : null;

      const ctx = {
        name: profile.display_name || profile.username || "você",
        lang: (profile as { preferred_language?: string }).preferred_language === "en" ? "en" : "pt",
        totalBrl: Number.isFinite(totalBrl) ? totalBrl : null,
        topHolding: top,
        usdBrl: typeof usdBrl === "number" ? usdBrl : null,
        fearGreed,
        usdcBrl: Number.isFinite(usdcBrl) ? usdcBrl : 0,
        lending: lending
          ? { token: lending.token || lending.symbol, apy: Number(lending.apy ?? lending.apyPct ?? 0) }
          : null,
        holdingMove,
        rebalance,
      };

      // Semanal (domingo): um resumo se ainda não enviou na janela
      if (!forceTest && isSunday && hour >= 10 && hour < 12 && !hadWeekly) {
        const msg = buildMessage("weekly_summary", ctx);
        if (msg) {
          const ok = await sendWhatsApp(phone, msg, profile.user_id, profile.wallet_address);
          if (ok) {
            phonesSentThisRun.add(phone);
            await admin.from("banker_proactive_sends").insert({
              user_id: profile.user_id,
              kind: "weekly",
              topic: "weekly_summary",
              phone,
              message_preview: msg.slice(0, 180),
            });
            sent++;
            details.push({ userId: profile.user_id, kind: "weekly", topic: "weekly_summary", phone });
          }
        }
        continue;
      }

      if (hadDaily && !forceTest) continue;

      // Notícia cruzada: só se a manchete citar o ativo (matchedSymbol). Sem match → sem alerta.
      let news: { title: string; source: string; url: string } | null = null;
      let newsExplain: string | null = null;
      let newsSymbol: string | null = null;
      let newsValueBrl = 0;
      let newsWeightPct: number | null = null;
      let newsChange24hPct: number | null = null;
      const newsLang =
        (profile as { preferred_language?: string }).preferred_language === "en" ? "en" as const : "pt" as const;
      const newsCandidates: Array<{ symbol: string; valueBrl: number; weightPct: number | null; change24hPct: number | null }> = [];
      if (holdingMove?.symbol) {
        newsCandidates.push({
          symbol: String(holdingMove.symbol).toUpperCase(),
          valueBrl: Number(holdingMove.valueBrl || 0),
          weightPct: totalBrl > 0 ? (Number(holdingMove.valueBrl || 0) / totalBrl) * 100 : null,
          change24hPct: holdingMove.change24hPct ?? null,
        });
      }
      if (top?.symbol && (!holdingMove || String(top.symbol).toUpperCase() !== String(holdingMove.symbol).toUpperCase())) {
        newsCandidates.push({
          symbol: String(top.symbol).toUpperCase(),
          valueBrl: totalBrl > 0 ? (top.pct / 100) * totalBrl : 0,
          weightPct: top.pct,
          change24hPct: null,
        });
      }
      for (const cand of newsCandidates) {
        if (!(cand.valueBrl >= 15)) continue;
        const packed = await fetchRankedHoldingNews(admin, cand.symbol, newsLang, {
          valueBrl: cand.valueBrl,
          change24hPct: cand.change24hPct,
          weightPct: cand.weightPct,
        });
        if (!packed.news) continue;
        news = packed.news;
        newsExplain = packed.explain;
        newsSymbol = cand.symbol;
        newsValueBrl = cand.valueBrl;
        newsWeightPct = cand.weightPct;
        newsChange24hPct = cand.change24hPct;
        break;
      }
      (ctx as {
        news?: typeof news;
        newsSymbol?: string | null;
        newsValueBrl?: number;
        newsExplain?: string | null;
        newsWeightPct?: number | null;
        newsChange24hPct?: number | null;
      }).news = news;
      (ctx as { newsSymbol?: string | null }).newsSymbol = newsSymbol;
      (ctx as { newsValueBrl?: number }).newsValueBrl = newsValueBrl;
      (ctx as { newsExplain?: string | null }).newsExplain = newsExplain;
      (ctx as { newsWeightPct?: number | null }).newsWeightPct = newsWeightPct;
      (ctx as { newsChange24hPct?: number | null }).newsChange24hPct = newsChange24hPct;

      // Prioriza alertas de carteira (movimento / notícia / rebalance).
      const available: Topic[] = [];
      if (holdingMove && news) available.push("why_moved");
      else if (holdingMove) available.push("holding_move");
      if (!holdingMove && news && newsSymbol && newsValueBrl >= 15) available.push("related_news");
      if (rebalance && rebalance.deltaBrl >= 15) available.push("rebalance_proposal");
      if (ctx.topHolding && ctx.topHolding.pct >= 40) available.push("concentration");
      if (ctx.usdBrl) available.push("usdbrl");
      if (fearGreed != null && (fearGreed <= 25 || fearGreed >= 75)) available.push("fear_greed");
      if (ctx.usdcBrl >= 50) available.push("idle_cash");
      if (ctx.totalBrl && ctx.totalBrl >= 1000) available.push("portfolio_milestone");
      if (ctx.lending?.apy && ctx.lending.apy > 0) available.push("lending_rate");
      if (!available.length) available.push("education");

      // Não repete tópico enviado a este número nos últimos 7 dias (exceto force de teste).
      const fresh = forceTest ? available : available.filter((t) => !recentTopics.has(t));
      const pool = fresh.length ? fresh : available;
      const topic = (forceTest && forcedTopic)
        ? forcedTopic
        : pickDailyTopic(`${phone}:${dayKey}`, pool);
      if (!topic) continue;
      const message = buildMessage(topic, ctx);
      if (!message) continue;

      const ok = await sendWhatsApp(phone, message, profile.user_id, profile.wallet_address);
      if (!ok) continue;

      phonesSentThisRun.add(phone);
      await admin.from("banker_proactive_sends").insert({
        user_id: profile.user_id,
        kind: "daily",
        topic,
        phone,
        message_preview: message.slice(0, 180),
      });

      // Persist into WhatsApp conversation history so "como isso me afeta?" has context.
      try {
        const { data: sess } = await admin
          .from("conversation_sessions")
          .select("id, updated_at")
          .eq("user_id", profile.user_id)
          .eq("channel", "whatsapp")
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        let sessionId = sess?.id as string | undefined;
        if (
          !sessionId ||
          !sess?.updated_at ||
          Date.now() - new Date(sess.updated_at).getTime() >= 12 * 60 * 60 * 1000
        ) {
          const { data: created } = await admin
            .from("conversation_sessions")
            .insert({
              user_id: profile.user_id,
              channel: "whatsapp",
              wallet_address: profile.wallet_address || null,
            })
            .select("id")
            .single();
          sessionId = created?.id as string | undefined;
        }
        if (sessionId) {
          const bankerMeta = {
            alertId: `wa-banker-${profile.user_id}-${Date.now()}-${topic}`,
            type:
              topic === "why_moved"
                ? "why_moved"
                : topic === "related_news"
                  ? "related_news"
                  : topic === "holding_move"
                    ? "holding_move"
                    : topic,
            symbol:
              topic === "related_news" || topic === "why_moved" || topic === "holding_move"
                ? String(
                  (ctx as { newsSymbol?: string }).newsSymbol ||
                    (ctx as { holdingMove?: { symbol?: string } }).holdingMove?.symbol ||
                    "",
                ).toUpperCase() || undefined
                : undefined,
            headline: (ctx as { news?: { title?: string } }).news?.title,
            source: (ctx as { news?: { source?: string } }).news?.source,
            url: (ctx as { news?: { url?: string } }).news?.url,
            valueBrl: Number((ctx as { newsValueBrl?: number }).newsValueBrl || 0) || undefined,
            weightPct: Number((ctx as { newsWeightPct?: number }).newsWeightPct || 0) || undefined,
            change24hPct: (ctx as { newsChange24hPct?: number | null }).newsChange24hPct ??
              (ctx as { holdingMove?: { change24hPct?: number } }).holdingMove?.change24hPct ??
              null,
            priceSource: "CoinGecko",
            createdAt: new Date().toISOString(),
          };
          await admin.from("conversation_messages").insert({
            session_id: sessionId,
            role: "assistant",
            content: message,
            metadata: { banker: bankerMeta, via: "banker_proactive", topic },
          });
          await admin
            .from("conversation_sessions")
            .update({ updated_at: new Date().toISOString() })
            .eq("id", sessionId);
        }
      } catch (persistErr) {
        console.warn("[banker-proactive] conversation_messages persist fail", persistErr);
      }

      sent++;
      details.push({ userId: profile.user_id, kind: "daily", topic, phone });
    }

    return new Response(JSON.stringify({
      sent,
      details,
      hour,
      weekday,
      testPhone: testPhone || undefined,
      force: forceTest || undefined,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[banker-proactive]", e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
