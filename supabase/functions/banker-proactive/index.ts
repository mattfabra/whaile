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
import { fetchSimplePrices } from "../_shared/coingeckoPro.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DISCLAIMER = "\n\n_Isso não é recomendação de investimento._";
const STOP_HINT = "\nPara parar estes avisos, responda *parar*.";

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
  ETH: "ethereum",
  JITO: "jito-governance-token",
  JITOSOL: "jito-staked-sol",
  BSOL: "blazestake-staked-sol",
  MSOL: "msol",
};

const NEWS_QUERY: Record<string, string> = {
  SOL: "Solana",
  BTC: "Bitcoin",
  ETH: "Ethereum",
  JITOSOL: "Jito Solana",
  BSOL: "Solana staking",
};

function truncateNewsSource(source: string, max = 28): string {
  const clean = source.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

async function fetchRelatedNews(
  symbol: string,
  lang: "pt" | "en" = "pt",
): Promise<{ title: string; source: string; url: string } | null> {
  try {
    const q = lang === "en"
      ? (NEWS_QUERY[symbol] || `${symbol} cryptocurrency`)
      : (NEWS_QUERY[symbol] || `${symbol} criptomoeda`);
    const loc = lang === "en"
      ? "hl=en-US&gl=US&ceid=US:en"
      : "hl=pt-BR&gl=BR&ceid=BR:pt-419";
    const url =
      `https://news.google.com/rss/search?q=${encodeURIComponent(q + " when:7d")}&${loc}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) return null;
    const xml = await res.text();
    const item = xml.match(/<item>[\s\S]*?<\/item>/);
    if (!item) return null;
    const title = (item[0].match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/)?.[1]
      || item[0].match(/<title>(.*?)<\/title>/)?.[1] || "").replace(/<[^>]*>/g, "").trim();
    const link = (item[0].match(/<link>(.*?)<\/link>/)?.[1] || "").trim();
    const source = (item[0].match(/<source[^>]*>(.*?)<\/source>/)?.[1] || (lang === "en" ? "news" : "notícia")).trim();
    if (!title || !link.startsWith("https://")) return null;
    return { title, source: truncateNewsSource(source), url: link };
  } catch {
    return null;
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

const DISCLAIMER_EN =
  "\n\n_Market data: CoinGecko when shown. Not investment advice._";
const STOP_HINT_EN = "\nReply *stop* to unsubscribe from WhatsApp alerts.";

// deno-lint-ignore no-explicit-any
function buildMessageEn(topic: Topic, ctx: any): string | null {
  const name = ctx.name || "there";
  const close = DISCLAIMER_EN + STOP_HINT_EN;
  if (topic === "holding_move") {
    const m = ctx.holdingMove;
    if (!m?.symbol || !(Math.abs(m.change24hPct) >= 5) || !(m.impactBrl >= 15)) return null;
    const up = m.change24hPct > 0;
    return (
      `*whaile · portfolio move*\n\n` +
      `${name}, *${m.symbol}* ${up ? "rose" : "fell"} ~*${Math.abs(m.change24hPct).toFixed(1)}%* in 24h.\n` +
      `In your position that is about *R$ ${brl(m.impactBrl)}* (position ~R$ ${brl(m.valueBrl)}).\n` +
      `Source: CoinGecko. Not a buy/sell order — open the app to review or rebalance.` +
      close
    );
  }
  if (topic === "why_moved") {
    const m = ctx.holdingMove;
    const n = ctx.news;
    if (!m?.symbol || !n?.title || !n?.url || !String(n.url).startsWith("https://")) return null;
    if (!(Math.abs(m.change24hPct) >= 5) || !(m.impactBrl >= 15)) return null;
    const up = m.change24hPct > 0;
    return (
      `*whaile · why it moved*\n\n` +
      `${name}, *${m.symbol}* ${up ? "rose" : "fell"} ~*${Math.abs(m.change24hPct).toFixed(1)}%* (CoinGecko) — impact ~*R$ ${brl(m.impactBrl)}*.\n` +
      `News: “${n.title}” — ${truncateNewsSource(n.source || "source")}\n${n.url}` +
      close
    );
  }
  if (topic === "related_news") {
    const n = ctx.news;
    const sym = ctx.newsSymbol;
    const valueBrl = Number(ctx.newsValueBrl || 0);
    if (!sym || !n?.title || !n?.url || !String(n.url).startsWith("https://") || !(valueBrl >= 15)) return null;
    return (
      `*whaile · news for your wallet*\n\n` +
      `${name}, you hold ~*R$ ${brl(valueBrl)}* in *${sym}*.\n` +
      `Headline: “${n.title}” — ${truncateNewsSource(n.source || "source")}\n${n.url}` +
      close
    );
  }
  if (topic === "rebalance_proposal") {
    const r = ctx.rebalance;
    if (!r?.symbol || !(r.deltaBrl >= 15) || !(r.fromPct >= 60)) return null;
    return (
      `*whaile · rebalance idea*\n\n` +
      `${name}, *${r.symbol}* is ~*${Math.round(r.fromPct)}%* of your portfolio.\n` +
      `Suggestion: trim toward ~50% (about *R$ ${brl(r.deltaBrl)}* into USDC).\n` +
      `Open Whaile to review and sign — nothing runs alone.` +
      close
    );
  }
  if (topic === "concentration") {
    const top = ctx.topHolding;
    if (!top?.symbol || !(top.pct >= 40)) return null;
    return (
      `*whaile · concentration*\n\n` +
      `${name}, about *${Math.round(top.pct)}%* of your wallet is in *${top.symbol}*. Worth checking if that still matches your plan.` +
      close
    );
  }
  if (topic === "idle_cash") {
    const cash = ctx.usdcBrl;
    if (!(cash >= 50)) return null;
    return (
      `*whaile · idle cash*\n\n` +
      `${name}, about *R$ ${brl(cash)}* sits idle in stables. Liquidity vs yield is your call — open the app if you want a lending prep.` +
      close
    );
  }
  if (topic === "education") {
    return (
      `*whaile · tip*\n\n` +
      `${name}, on Whaile every trade only runs after you sign.\n` +
      `The AI informs and prepares — you decide.` +
      close
    );
  }
  // Fallback: still send a short English wrapper if PT body exists.
  return null;
}

// deno-lint-ignore no-explicit-any
function buildMessage(topic: Topic, ctx: any): string | null {
  if (ctx.lang === "en") {
    const en = buildMessageEn(topic, ctx);
    if (en) return en;
  }
  const name = ctx.name || "você";
  const close = DISCLAIMER + STOP_HINT;

  if (topic === "weekly_summary") {
    const total = ctx.totalBrl;
    if (!(typeof total === "number" && Number.isFinite(total) && total > 0)) return null;
    return (
      `*whaile · resumo da semana*\n\n` +
      `Oi, ${name}. Sua carteira está em torno de *R$ ${brl(total)}* agora.\n` +
      `Serve como foto do momento: ajuda a ver se o tamanho da posição mudou — o valor sobe e desce o tempo todo.` +
      close
    );
  }
  if (topic === "concentration") {
    const top = ctx.topHolding;
    if (!top?.symbol || !(top.pct >= 40)) return null;
    return (
      `*whaile · concentração*\n\n` +
      `${name}, cerca de *${Math.round(top.pct)}%* do que aparece na carteira está em *${top.symbol}*.\n` +
      `Quando um ativo pesa muito, a carteira tende a acompanhar mais os movimentos dele (pra cima e pra baixo). Vale só olhar se essa concentração ainda faz sentido pro seu plano.` +
      close
    );
  }
  if (topic === "usdbrl") {
    const rate = ctx.usdBrl;
    if (!(rate > 0)) return null;
    return (
      `*whaile · dólar*\n\n` +
      `O USDBRL está em torno de *R$ ${brl(rate)}* agora.\n` +
      `Dólar mais alto costuma aumentar o valor em reais de ativos cotados em USD; dólar mais baixo faz o contrário. Quem tem cripto/stable em dólar sente isso na conversão pra BRL.` +
      close
    );
  }
  if (topic === "fear_greed") {
    const fg = ctx.fearGreed;
    if (fg == null) return null;
    if (fg > 25 && fg < 75) return null;
    if (fg <= 25) {
      return (
        `*whaile · Fear & Greed*\n\n` +
        `O índice está em *${fg}* (*medo extremo*).\n` +
        `É um termômetro de sentimento do mercado (0 = pânico, 100 = euforia).\n` +
        `Em faixas baixas (abaixo de ~25), o mercado costuma estar mais pessimista — historicamente muita gente trata isso como momento de *estudar* oportunidades de compra com calma, não como ordem automática. Em pânico também há mais volatilidade e risco de cair mais.` +
        close
      );
    }
    return (
      `*whaile · Fear & Greed*\n\n` +
      `O índice está em *${fg}* (*ganância extrema*).\n` +
      `É um termômetro de sentimento do mercado (0 = pânico, 100 = euforia).\n` +
      `Em faixas altas (acima de ~75), o clima costuma ser de euforia — historicamente isso aparece perto de correções. Serve pra lembrar de revisar risco e tamanho de posição, não pra “sair vendendo tudo”.` +
      close
    );
  }
  if (topic === "idle_cash") {
    const cash = ctx.usdcBrl;
    if (!(cash >= 50)) return null;
    return (
      `*whaile · caixa*\n\n` +
      `${name}, há cerca de *R$ ${brl(cash)}* em stablecoin ociosa na carteira.\n` +
      `Caixa parado preserva liquidez e reduz oscilação; em troca, não busca rendimento. Alternativas comuns (com riscos próprios): emprestar em protocolo, diversificar ou manter reserva. A escolha e a assinatura são suas.` +
      close
    );
  }
  if (topic === "portfolio_milestone") {
    const total = ctx.totalBrl;
    if (!(total >= 1000)) return null;
    return (
      `*whaile · marco*\n\n` +
      `${name}, sua carteira está em torno de *R$ ${brl(total)}* na leitura atual.\n` +
      `Marcos ajudam a acompanhar o tamanho da posição ao longo do tempo — não são meta nem sinal de comprar/vender.` +
      close
    );
  }
  if (topic === "lending_rate") {
    const lend = ctx.lending;
    if (!lend?.token || !(lend.apy > 0)) return null;
    return (
      `*whaile · rendimento*\n\n` +
      `Sua posição de emprestar em *${lend.token}* mostra APY estimado perto de *${lend.apy.toFixed(1)}%* a.a. (fonte do protocolo).\n` +
      `Esse percentual muda com a demanda por empréstimo no protocolo e *não* é garantia de quanto você vai receber. Risco de smart contract e de liquidez continua existindo.` +
      close
    );
  }
  if (topic === "education") {
    return (
      `*whaile · educação*\n\n` +
      `${name}, na whaile cada operação só roda depois da sua assinatura.\n` +
      `A IA informa, compara cenários e prepara o passo — você decide. Se algum termo ou número da carteira confundir, pergunta aqui ou no chat.` +
      close
    );
  }
  if (topic === "holding_move") {
    const m = ctx.holdingMove;
    if (!m?.symbol || !(Math.abs(m.change24hPct) >= 5) || !(m.impactBrl >= 15)) return null;
    const up = m.change24hPct > 0;
    return (
      `*whaile · movimento na carteira*\n\n` +
      `${name}, *${m.symbol}* ${up ? "subiu" : "caiu"} ~*${Math.abs(m.change24hPct).toFixed(1)}%* em 24h.\n` +
      `Na sua posição isso mexe cerca de *R$ ${brl(m.impactBrl)}* (posição ~R$ ${brl(m.valueBrl)}).\n` +
      `Fonte: CoinGecko. Isso não é ordem de compra/venda — no app eu posso explicar ou montar um rebalance pra você assinar.` +
      close
    );
  }
  if (topic === "rebalance_proposal") {
    const r = ctx.rebalance;
    if (!r?.symbol || !(r.deltaBrl >= 15) || !(r.fromPct >= 60)) return null;
    return (
      `*whaile · proposta de rebalance*\n\n` +
      `${name}, *${r.symbol}* está com ~*${Math.round(r.fromPct)}%* da carteira.\n` +
      `Sugestão: reduzir para ~50% (cerca de *R$ ${brl(r.deltaBrl)}* para USDC/reserva) pra baixar concentração.\n` +
      `Não garante ganho. Abra o app Whaile pra revisar e assinar o passo — nada executa sozinho.` +
      close
    );
  }
  if (topic === "why_moved") {
    const m = ctx.holdingMove;
    const n = ctx.news;
    if (!m?.symbol || !n?.title || !n?.url || !String(n.url).startsWith("https://")) return null;
    if (!(Math.abs(m.change24hPct) >= 5) || !(m.impactBrl >= 15)) return null;
    const up = m.change24hPct > 0;
    return (
      `*whaile · por que moveu*\n\n` +
      `${name}, *${m.symbol}* ${up ? "subiu" : "caiu"} ~*${Math.abs(m.change24hPct).toFixed(1)}%* (CoinGecko) — impacto ~*R$ ${brl(m.impactBrl)}* na sua posição.\n` +
      `Notícia: “${n.title}” — ${truncateNewsSource(n.source || "fonte")}\n${n.url}\n` +
      `Abra o app se quiser rebalance ou só acompanhar.` +
      close
    );
  }
  if (topic === "related_news") {
    const n = ctx.news;
    const sym = ctx.newsSymbol;
    const valueBrl = Number(ctx.newsValueBrl || 0);
    if (!sym || !n?.title || !n?.url || !String(n.url).startsWith("https://") || !(valueBrl >= 15)) return null;
    return (
      `*whaile · notícia da sua carteira*\n\n` +
      `${name}, você tem ~*R$ ${brl(valueBrl)}* em *${sym}*.\n` +
      `Saiu: “${n.title}” — ${truncateNewsSource(n.source || "fonte")}\n${n.url}\n` +
      `Isso não é recomendação — só um aviso do que toca o que você já tem.` +
      close
    );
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
        "user_id, display_name, username, wallet_address, whatsapp_number, whatsapp_messages_consent_at, whatsapp_messages_opted_out_at, preferred_language",
      )
      .not("whatsapp_number", "is", null)
      .not("whatsapp_messages_consent_at", "is", null)
      .is("whatsapp_messages_opted_out_at", null)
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

      // Movimento 24h via CoinGecko Pro (quando a key existir) nos maiores holdings.
      let holdingMove: {
        symbol: string;
        change24hPct: number;
        valueBrl: number;
        impactBrl: number;
      } | null = null;
      try {
        const ranked = holdings
          .map((t: { symbol?: string; valueBrl?: number; currentBrl?: number }) => ({
            symbol: String(t.symbol || "").toUpperCase(),
            valueBrl: Number(t.valueBrl ?? t.currentBrl ?? 0),
          }))
          .filter((t: { symbol: string; valueBrl: number }) => t.valueBrl >= 15 && SYMBOL_TO_CG[t.symbol])
          .sort((a: { valueBrl: number }, b: { valueBrl: number }) => b.valueBrl - a.valueBrl)
          .slice(0, 5);
        if (ranked.length) {
          const ids = ranked.map((t: { symbol: string }) => SYMBOL_TO_CG[t.symbol]);
          const prices = await fetchSimplePrices(ids);
          for (const h of ranked) {
            const id = SYMBOL_TO_CG[h.symbol];
            const ch = Number(prices[id]?.usd_24h_change);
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

      // Notícia cruzada: só do holding que moveu ou do top holding.
      let news: { title: string; source: string; url: string } | null = null;
      const newsSymbol = holdingMove?.symbol || top?.symbol || null;
      const newsValueBrl = holdingMove?.valueBrl
        || (top && totalBrl > 0 ? (top.pct / 100) * totalBrl : 0);
      if (newsSymbol) {
        news = await fetchRelatedNews(
          String(newsSymbol).toUpperCase(),
          (profile as { preferred_language?: string }).preferred_language === "en" ? "en" : "pt",
        );
      }
      (ctx as { news?: typeof news; newsSymbol?: string | null; newsValueBrl?: number }).news = news;
      (ctx as { newsSymbol?: string | null }).newsSymbol = newsSymbol;
      (ctx as { newsValueBrl?: number }).newsValueBrl = newsValueBrl;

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
