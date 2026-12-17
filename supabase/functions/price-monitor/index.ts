import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { requireMachineCaller, rateLimit } from "../_shared/guard.ts";
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { readUsdcCash, cashContext } from './usdcCash.ts';


const MINT_MAP: Record<string, string> = {
  SOL: "So11111111111111111111111111111111111111112",
  BTC: "3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh",
  ETH: "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs",
  USDT: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
  USDC: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  BONK: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  JUP: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  RAY: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
  PYTH: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3",
  RENDER: "rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof",
  TRX: "GbbesPbaYh5uiAZSYNXTc7w9jty1rpg3P9L4JeN4LkKc",
  SUI: "suifhC9gU1VbJAPYPTBkHJyyyStKGLLYPVDTmPoqbvA",
  ENA: "72QvBVwpxqmheEPfaCwWSWqEFsUy3rhWt6JhQBMNTwD1",
};

async function fetchPrices(): Promise<Record<string, number>> {
  const mintIds = Object.values(MINT_MAP).join(",");
  // Jupiter Price v3: resposta indexada por mint com campo usdPrice.
  let res = await fetch(`https://lite-api.jup.ag/price/v3?ids=${mintIds}`);
  if (!res.ok) res = await fetch(`https://api.jup.ag/price/v3?ids=${mintIds}`);
  if (!res.ok) return {};
  const json = await res.json();
  const mintToSymbol = Object.fromEntries(Object.entries(MINT_MAP).map(([s, m]) => [m, s]));
  const prices: Record<string, number> = {};
  for (const [mint, data] of Object.entries(json || {}) as any) {
    const symbol = mintToSymbol[mint];
    const usd = Number(data?.usdPrice);
    if (symbol && Number.isFinite(usd) && usd > 0) {
      prices[symbol] = usd;
    }
  }
  // Alertas antigos gravados como RNDR continuam recebendo o preço do RENDER.
  if (prices.RENDER) prices.RNDR = prices.RENDER;
  return prices;
}

async function sendWhatsApp(phone: string, message: string, userId: string | null, walletAddress: string): Promise<boolean> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  
  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/send-whatsapp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${anonKey}`,
        "x-internal-secret": Deno.env.get("INTERNAL_SECRET") ?? "",
      },
      body: JSON.stringify({ phone, message, type: "order", userId, walletAddress }),
    });
    if (!res.ok) console.error("send-whatsapp falhou:", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("Failed to send WhatsApp:", e);
    return false;
  }
}

async function sendTelegram(chatId: number, message: string, order: any) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const appUrl = "https://whaile.com.br";

  // For swap orders, add an inline button that deep-links into the app to confirm
  const buttons = order.type === "swap"
    ? [[{ text: "🐳 Abrir na Whaile", url: `${appUrl}/?action=swap&from=${encodeURIComponent(order.from_token || "")}&to=${encodeURIComponent(order.to_token || "")}&amount=${order.amount || ""}` }]]
    : undefined;

  try {
    await fetch(`${supabaseUrl}/functions/v1/telegram-send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
        "x-internal-secret": Deno.env.get("INTERNAL_SECRET") ?? "",
      },
      body: JSON.stringify({ chatId, message, parseMode: "Markdown", buttons }),
    });
  } catch (e) {
    console.error("Failed to send Telegram:", e);
  }
}


// --- Alertas de preco criados pelo usuario (WhatsApp/site) ---
// deno-lint-ignore no-explicit-any
async function processPriceAlerts(admin: any, prices: Record<string, number>, brlRate: number): Promise<number> {
  const { data: alerts } = await admin
    .from("price_alerts")
    .select("id, user_id, token_symbol, direction, target_price, currency, channel")
    .eq("status", "active");

  if (!alerts?.length) return 0;

  let count = 0;
  for (const alert of alerts) {
    const symbol = String(alert.token_symbol || "").toUpperCase();
    const usdPrice = prices[symbol];
    if (!usdPrice) continue;

    const currency = String(alert.currency || "BRL").toUpperCase();
    const current = currency === "USD" ? usdPrice : usdPrice * brlRate;
    const target = Number(alert.target_price);
    const hit = alert.direction === "below" ? current <= target : current >= target;
    if (!hit) continue;

    const fmt = (v: number) =>
      currency === "USD"
        ? `US$ ${v.toFixed(2)}`
        : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    const message =
      `*Alerta de preco*\n\n${symbol} chegou a ${fmt(current)} ` +
      `(seu alvo era ${alert.direction === "below" ? "abaixo de" : "acima de"} ${fmt(target)}).\n\n` +
      `Quer fazer alguma operacao com isso? E so me falar.`;

    const { data: profile } = await admin
      .from("profiles")
      .select("whatsapp_number")
      .eq("user_id", alert.user_id)
      .maybeSingle();

    // Sem WhatsApp, o alerta continua ativo; em falha, fica para a próxima rodada.
    if (!profile?.whatsapp_number) continue;
    const delivered = await sendWhatsApp(profile.whatsapp_number, message, alert.user_id, "");
    if (!delivered) continue;

    await admin
      .from("price_alerts")
      .update({ status: "triggered", triggered_at: new Date().toISOString() })
      .eq("id", alert.id);

    count++;
  }

  return count;
}

// --- Alertas de movimento forte do mercado (BTC, ETH, SOL) ---
const MARKET_TOKENS = ["BTC", "ETH", "SOL"];
const MARKET_MIN_MOVE = 5; // % minimo global
const MARKET_COOLDOWN_MS = 6 * 60 * 60 * 1000; // 1 aviso por ativo a cada 6h
const MARKET_REFERENCE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const MARKET_MAX_USERS = 200;

const brlFmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Alerta educativo de queda: nunca executa nada, só abre o Swap para o usuário revisar e assinar. */
// deno-lint-ignore no-explicit-any
export function buildDipMessage(symbol: string, dropPct: number, priceBRL: string, dca: any[], cash = 'Saldo atual de USDC indisponível; confira sua carteira no app.'): string {
  const dcaLine = dca.length
    ? `Você tem ${dca.length === 1 ? "um aporte recorrente ativo" : `${dca.length} aportes recorrentes ativos`} (${dca.map((d) => `${brlFmt(Number(d.amount_brl) || 0)} ${d.frequency === "weekly" ? "por semana" : "por mês"} em ${d.label || "seu investimento"}`).join("; ")}). No DCA, o mesmo valor compra mais unidades quando o preço cai, o que reduz o preço médio ao longo do tempo.`
    : `Na estratégia de aportes recorrentes (DCA), você investe o mesmo valor em datas fixas e, nas quedas, esse valor compra mais unidades. Quedas fortes já aconteceram outras vezes, e o comportamento passado não garante o que vem depois.`;
  return `*Queda forte no mercado*\n\n` +
    `${symbol} caiu ${dropPct.toFixed(1)}% nas últimas horas e está em ${priceBRL}.\n\n` +
    `${dcaLine}\n\n` +
    `${cash}\n\n` +
    `Isto não é recomendação de investimento. Quedas podem continuar.\n\n` +
    `Para parar estes avisos, é só me dizer "desliga o monitor de mercado".`;
}

// deno-lint-ignore no-explicit-any
async function processMarketMoves(admin: any, prices: Record<string, number>, brlRate: number, observedBrlRate: number | null): Promise<number> {
  const now = Date.now();
  let sent = 0;
  const cashByWallet = new Map<string, number | null>();
  const heliusKey = Deno.env.get('HELIUS_API_KEY');

  const { data: states } = await admin
    .from("market_alert_state")
    .select("token_symbol, reference_price, reference_at, last_alert_at")
    .in("token_symbol", MARKET_TOKENS);

  const byToken = new Map<string, any>((states || []).map((s: any) => [s.token_symbol, s]));

  for (const symbol of MARKET_TOKENS) {
    const price = prices[symbol];
    if (!price || !Number.isFinite(price)) continue;

    const state = byToken.get(symbol);
    if (!state) {
      await admin.from("market_alert_state").upsert(
        { token_symbol: symbol, reference_price: price, reference_at: new Date().toISOString() },
        { onConflict: "token_symbol" }
      );
      continue;
    }

    const reference = Number(state.reference_price);
    const referenceAge = now - new Date(state.reference_at).getTime();
    if (!reference || reference <= 0) continue;

    const movePct = ((price - reference) / reference) * 100;
    const cooling = state.last_alert_at && now - new Date(state.last_alert_at).getTime() < MARKET_COOLDOWN_MS;

    if (Math.abs(movePct) < MARKET_MIN_MOVE || cooling) {
      // Referencia envelhecida sem movimento relevante: renova a base de comparacao.
      if (referenceAge > MARKET_REFERENCE_MAX_AGE_MS) {
        await admin
          .from("market_alert_state")
          .update({ reference_price: price, reference_at: new Date().toISOString() })
          .eq("token_symbol", symbol);
      }
      continue;
    }

    const direction = movePct > 0 ? "subiu" : "caiu";
    const priceBRL = (price * brlRate).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    const { data: prefs } = await admin
      .from("alfred_preferences")
      .select("user_id, market_alerts_threshold")
      .eq("market_alerts_enabled", true)
      .limit(MARKET_MAX_USERS);

    const targets = (prefs || []).filter(
      (p: any) => Math.abs(movePct) >= Number(p.market_alerts_threshold ?? MARKET_MIN_MOVE)
    );

    if (targets.length) {
      const { data: profiles } = await admin
        .from("profiles")
        .select("user_id, whatsapp_number, wallet_address, wallet_verified")
        .in("user_id", targets.map((t: any) => t.user_id));

      const message =
        `*Movimento forte no mercado*\n\n` +
        `${symbol} ${direction} ${Math.abs(movePct).toFixed(1)}% nas ultimas horas e esta em ${priceBRL}.\n\n` +
        `Isto NAO e indicacao nem sugestao de investimento. Faca sua propria pesquisa.\n\n` +
        `Se quiser, eu te mostro como isso afeta a sua carteira — e so perguntar.`;

      // Queda forte: contextualiza com o aporte recorrente (DCA) do usuário, se houver.
      const dcaByUser = new Map<string, any[]>();
      if (movePct < 0) {
        const { data: dca } = await admin
          .from("scheduled_investments")
          .select("user_id, amount_brl, frequency, label")
          .eq("status", "active")
          .in("user_id", targets.map((t: any) => t.user_id));
        for (const d of dca || []) dcaByUser.set(d.user_id, [...(dcaByUser.get(d.user_id) || []), d]);
      }

      for (const p of profiles || []) {
        if (!p.whatsapp_number) continue;
        let cashAmount: number | null = null;
        if (movePct < 0 && p.wallet_verified === true && p.wallet_address && heliusKey) {
          if (!cashByWallet.has(p.wallet_address)) cashByWallet.set(p.wallet_address, await readUsdcCash(p.wallet_address, `https://mainnet.helius-rpc.com/?api-key=${heliusKey}`));
          cashAmount = cashByWallet.get(p.wallet_address) ?? null;
        }
        await sendWhatsApp(p.whatsapp_number, movePct < 0 ? buildDipMessage(symbol, Math.abs(movePct), priceBRL, dcaByUser.get(p.user_id) || [], cashContext(cashAmount, prices.USDC, observedBrlRate)) : message, p.user_id, "");
        sent++;
      }
    }

    await admin
      .from("market_alert_state")
      .update({
        reference_price: price,
        reference_at: new Date().toISOString(),
        last_alert_at: new Date().toISOString(),
        last_alert_direction: movePct > 0 ? "up" : "down",
        updated_at: new Date().toISOString(),
      })
      .eq("token_symbol", symbol);
  }

  return sent;
}


// --- Avisos de noticias que mexem com o preco (BTC, ETH, SOL) ---
// Fonte: busca de noticias (Tavily), incluindo posts do X/Twitter. Cada
// noticia so e enviada uma vez (tabela market_news_alerts).
const NEWS_MAX_USERS = 200;
const NEWS_QUERY =
  "breaking bitcoin news price impact ETF regulation golden cross all-time high crash rally";

function newsKey(url: string, title: string): string {
  const base = (url || title).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 120);
  return base || title.slice(0, 60);
}

// deno-lint-ignore no-explicit-any
async function processMarketNews(admin: any): Promise<number> {
  const key = Deno.env.get("TAVILY_API_KEY");
  if (!key) return 0;

  let results: any[] = [];
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        query: NEWS_QUERY,
        topic: "news",
        days: 1,
        max_results: 5,
        search_depth: "basic",
        include_domains: ["x.com", "twitter.com", "coindesk.com", "cointelegraph.com", "theblock.co", "reuters.com"],
      }),
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) {
      console.error("[price-monitor] Tavily falhou:", res.status, await res.text());
      return 0;
    }
    const json = await res.json();
    results = Array.isArray(json?.results) ? json.results : [];
  } catch (e) {
    console.error("[price-monitor] Tavily erro:", e);
    return 0;
  }

  // Só noticias com peso real de mercado.
  const RELEVANT = /(etf|sec\b|regula|fed\b|halving|golden cross|death cross|all-time high|record|crash|plunge|surge|rally|liquidat|hack|approv)/i;
  const candidates = results
    .filter((r) => RELEVANT.test(`${r?.title || ""} ${r?.content || ""}`))
    .slice(0, 2);
  if (!candidates.length) return 0;

  let sent = 0;
  for (const item of candidates) {
    const title = String(item?.title || "").trim();
    const url = String(item?.url || "").trim();
    if (!title) continue;

    const keyId = newsKey(url, title);
    const { data: already } = await admin
      .from("market_news_alerts")
      .select("id")
      .eq("news_key", keyId)
      .maybeSingle();
    if (already) continue;

    const { data: prefs } = await admin
      .from("alfred_preferences")
      .select("user_id")
      .eq("market_alerts_enabled", true)
      .limit(NEWS_MAX_USERS);
    const userIds = (prefs || []).map((p: any) => p.user_id);
    if (!userIds.length) continue;

    const { data: profiles } = await admin
      .from("profiles")
      .select("user_id, whatsapp_number")
      .in("user_id", userIds);

    const resumo = String(item?.content || "").replace(/\s+/g, " ").slice(0, 260);
    const message =
      `*Noticia que pode mexer no preco*\n\n${title}\n\n` +
      (resumo ? `${resumo}\n\n` : "") +
      (url ? `${url}\n\n` : "") +
      `Isto NAO e indicacao nem sugestao de investimento. Faca sua propria pesquisa antes de decidir.\n\n` +
      `Se quiser, eu explico o que isso significa para a sua carteira.`;

    let delivered = 0;
    for (const p of profiles || []) {
      if (!p.whatsapp_number) continue;
      await sendWhatsApp(p.whatsapp_number, message, p.user_id, "");
      delivered++;
    }

    await admin.from("market_news_alerts").insert({
      news_key: keyId,
      token_symbol: /eth/i.test(title) ? "ETH" : /\bsol\b|solana/i.test(title) ? "SOL" : "BTC",
      title,
      url: url || null,
      source: String(item?.url || "").includes("x.com") ? "X" : "news",
      sent_count: delivered,
    });

    sent += delivered;
  }

  return sent;
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Cron chama sem segredo hoje; enquanto isso limitamos por IP para evitar abuso.
  const machine = requireMachineCaller(req, corsHeaders);
  if (machine) {
    const guard = rateLimit(req, corsHeaders, { name: "price-monitor", limit: 6, windowMs: 300_000 });
    if (guard) return guard;
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Get all active orders
    const { data: orders, error } = await supabaseAdmin
      .from("conditional_orders")
      .select("*")
      .eq("status", "active");

    if (error) {
      console.error("Error fetching orders:", error);
      return new Response(JSON.stringify({ error: "Failed to fetch orders" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }


    // Fetch current prices
    const prices = await fetchPrices();
    let triggered = 0;

    // Fetch USD/BRL rate
    let brlRate = 5.70;
    let observedBrlRate: number | null = null;
    try {
      const brlRes = await fetch("https://economia.awesomeapi.com.br/json/last/USD-BRL");
      if (brlRes.ok) {
        const brlJson = await brlRes.json();
        brlRate = Number(brlJson?.USDBRL?.bid) || 5.70;
        const observed = Number(brlJson?.USDBRL?.bid);
        if (Number.isFinite(observed) && observed > 0) observedBrlRate = observed;
      }
    } catch {}

    for (const order of orders || []) {
      const token = order.trigger_token?.toUpperCase();
      const currentPrice = prices[token];

      if (!currentPrice) {
        console.log(`No price found for ${token}, skipping order ${order.id}`);
        continue;
      }

      // Check if price reached trigger
      const triggerPrice = Number(order.trigger_price);
      const direction = order.type === "alert_below" ? "below" : "above";
      const priceReached = direction === "below" 
        ? currentPrice <= triggerPrice 
        : currentPrice >= triggerPrice;

      if (!priceReached) continue;

      // Update order status
      await supabaseAdmin
        .from("conditional_orders")
        .update({ status: "triggered", updated_at: new Date().toISOString() })
        .eq("id", order.id);

      triggered++;

      // Build alert message once
      let message = "";
      const priceBRL = (currentPrice * brlRate).toFixed(2);
      if (order.type === "swap") {
        message = `🎯 *Whaile Alert*: ${token} atingiu $${currentPrice.toFixed(2)} (R$ ${priceBRL})!\n\nSua ordem de compra de ${order.amount} ${order.to_token} está pronta.\n\nAcesse a Whaile para confirmar a operação.`;
      } else {
        message = `🔔 *Whaile Alert*: ${token} atingiu $${currentPrice.toFixed(2)} (R$ ${priceBRL})!\n\nSeu alerta de preço foi ativado.`;
      }

      // Fan out: WhatsApp + Telegram
      if (order.user_id) {
        const [{ data: profile }, { data: tgConn }, { data: pref }] = await Promise.all([
          supabaseAdmin
            .from("profiles")
            .select("whatsapp_number")
            .eq("user_id", order.user_id)
            .single(),
          supabaseAdmin
            .from("telegram_connections")
            .select("telegram_chat_id")
            .eq("user_id", order.user_id)
            .eq("is_active", true)
            .maybeSingle(),
          supabaseAdmin
            .from("alfred_preferences")
            .select("telegram_enabled, telegram_price_alerts")
            .eq("user_id", order.user_id)
            .maybeSingle(),
        ]);

        if (profile?.whatsapp_number) {
          await sendWhatsApp(profile.whatsapp_number, message, order.user_id, order.wallet_address);
          await supabaseAdmin
            .from("conditional_orders")
            .update({ whatsapp_notified: true })
            .eq("id", order.id);
        }

        const tgAllowed = (pref?.telegram_enabled !== false) && (pref?.telegram_price_alerts !== false);
        if (tgConn?.telegram_chat_id && tgAllowed) {
          await sendTelegram(tgConn.telegram_chat_id, message, order);
          await supabaseAdmin
            .from("conditional_orders")
            .update({ telegram_notified: true })
            .eq("id", order.id);
        }
      }

    }

    const alertsTriggered = await processPriceAlerts(supabaseAdmin, prices, brlRate);
    const marketAlerts = await processMarketMoves(supabaseAdmin, prices, brlRate, observedBrlRate);
    // Envio de "Notícias que pode mexer o mercado" pausado a pedido do usuário.
    const newsAlerts = 0;

    return new Response(
      JSON.stringify({ message: `Processed ${orders?.length || 0} orders, ${triggered} triggered, ${alertsTriggered} price alerts, ${marketAlerts} market alerts, ${newsAlerts} news alerts (news alerts paused)` }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("price-monitor error:", e);
    return new Response(
      JSON.stringify({ error: (e as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
