import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { requireMachineCaller, rateLimit } from "../_shared/guard.ts";
import { buildServerSnapshot } from "../_shared/alfred/serverSnapshot.ts";
import { fetchUsdBrlRate } from "../_shared/fx.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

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
  RNDR: "rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof",
  RENDER: "rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof",
  TRX: "GbbesPbaYh5uiAZSYNXTc7w9jty1rpg3P9L4JeN4LkKc",
  SUI: "suifhC9gU1VbJAPYPTBkHJyyyStKGLLYPVDTmPoqbvA",
  ENA: "72QvBVwpxqmheEPfaCwWSWqEFsUy3rhWt6JhQBMNTwD1",
  PAXG: "C6oFsE8nXRDStSQDe7HKsTv5LZgNCgSb4gcELWnicjLW",
  // Ações tokenizadas (xStocks / Backed Finance)
  AAPLX: "XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp",
  TSLAX: "XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB",
  NVDAX: "Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh",
  MSFTX: "XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX",
  GOOGLX: "XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN",
  METAX: "Xsa62P5mvPszXL1krVUnU5ar38bBSVcWAB6fmPCo5Zu",
  AMZNX: "Xs3eBt7uRfJX8QUs4suhyU8p2M6DoUDrJyWBa8LLZsg",
  COINX: "Xs7ZdzSHLU9ftNJsii5fCeJhoRWSC32SQGzGQtePxNu",
  MSTRX: "XsP7xzNPvEHS1m6qfanPUGjNmdnmsLKEoNAnHjdxxyZ",
  SPYX: "XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W",
};

// Rótulo amigável para exibição (evita "AAPLX")
const LABELS: Record<string, string> = {
  AAPLX: "Apple (AAPLx)",
  TSLAX: "Tesla (TSLAx)",
  NVDAX: "Nvidia (NVDAx)",
  MSFTX: "Microsoft (MSFTx)",
  GOOGLX: "Google (GOOGLx)",
  METAX: "Meta (METAx)",
  AMZNX: "Amazon (AMZNx)",
  COINX: "Coinbase (COINx)",
  MSTRX: "MicroStrategy (MSTRx)",
  SPYX: "S&P 500 (SPYx)",
  PAXG: "Ouro digital (PAXG)",
};

function label(symbol: string): string {
  return LABELS[symbol] || symbol;
}

function brl(value: number): string {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

interface NewsItem {
  title: string;
  url: string;
  date?: string;
  content?: string;
  summary?: string;
}

// Moedas sempre presentes na cotação, independentemente das preferências.
const CORE_TOKENS = ["BTC", "ETH", "SOL", "USDT"];

// Somente portais reconhecidos, editorialmente responsáveis e seguros.
// Nada de redes sociais, blogs pessoais, fóruns ou agregadores.
const TRUSTED_DOMAINS = [
  // Brasil
  "infomoney.com.br",
  "valor.globo.com",
  "g1.globo.com",
  "exame.com",
  "estadao.com.br",
  "folha.uol.com.br",
  "cnnbrasil.com.br",
  "poder360.com.br",
  "seudinheiro.com",
  "investnews.com.br",
  "moneytimes.com.br",
  "portaldobitcoin.uol.com.br",
  "livecoins.com.br",
  "bemaisbrasil.com.br",
  // Internacional
  "reuters.com",
  "bloomberg.com",
  "wsj.com",
  "ft.com",
  "cnbc.com",
  "forbes.com",
  "coindesk.com",
  "cointelegraph.com",
  "theblock.co",
  "decrypt.co",
  "barrons.com",
  "marketwatch.com",
  "apnews.com",
  "axios.com",
  "businessinsider.com",
  "yahoo.com",
];

const BLOCKED_DOMAINS = [
  "instagram.com",
  "facebook.com",
  "tiktok.com",
  "x.com",
  "twitter.com",
  "threads.net",
  "reddit.com",
  "medium.com",
  "youtube.com",
  "telegram.org",
  "t.me",
  "linkedin.com",
  "quora.com",
  "blogspot.com",
  "wordpress.com",
  "substack.com",
];

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

function isTrustedSource(url: string): boolean {
  const host = hostOf(url);
  if (!host) return false;
  if (BLOCKED_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) return false;
  return TRUSTED_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
}

/**
 * Notícias recentes via Tavily, sem repetição de manchete.
 * days = 2 no Morning Call (dia anterior), 7 no Resumo Semanal.
 */
async function fetchNews(days: number, max: number): Promise<NewsItem[]> {
  const key = Deno.env.get("TAVILY_API_KEY");
  if (!key) return [];
  try {
    const res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: key,
        query:
          days > 3
            ? "principais acontecimentos da semana no mercado cripto, bitcoin, solana e bolsa americana"
            : "principais notícias de ontem sobre bitcoin, solana, cripto e bolsa americana",
        topic: "news",
        days,
        max_results: 25,
        search_depth: "basic",
        include_domains: TRUSTED_DOMAINS,
        exclude_domains: BLOCKED_DOMAINS,
      }),
    });
    if (!res.ok) return [];
    const json = await res.json();
    const seenTitle = new Set<string>();
    const seenHost = new Map<string, number>();
    const out: NewsItem[] = [];
    for (const r of (json?.results || []) as Array<Record<string, unknown>>) {
      const title = String(r.title || "").trim();
      const url = String(r.url || "");
      if (!title || !url) continue;
      // Trava dupla: mesmo com include_domains, revalidamos a origem.
      if (!isTrustedSource(url)) continue;
      const norm = title.toLowerCase().replace(/[^a-z0-9à-ú ]/gi, "").slice(0, 60);
      if (seenTitle.has(norm)) continue;
      const host = hostOf(url);
      const perHost = seenHost.get(host) || 0;
      if (perHost >= 2) continue;
      seenTitle.add(norm);
      seenHost.set(host, perHost + 1);
      out.push({
        title,
        url,
        date: r.published_date as string | undefined,
        content: String(r.content || "").slice(0, 1200),
      });
      if (out.length >= max) break;
    }
    return out;
  } catch (e) {
    console.error("[morning-call] Tavily error:", e);
    return [];
  }
}


/**
 * Resume cada matéria em 1-2 frases em português, tom de concierge.
 * Se a IA falhar, mantém o trecho original como resumo.
 */
async function summarizeNews(news: NewsItem[]): Promise<NewsItem[]> {
  if (!news.length) return news;
  const apiKey = Deno.env.get("LOVABLE_API_KEY");
  // Sem tradução disponível não repetimos o trecho original (inglês): a
  // mensagem do WhatsApp precisa ficar inteira em português.
  const fallback = () => news.map((n) => ({ ...n, summary: "" }));
  if (!apiKey) return fallback();

  try {
    const payload = news.map((n, i) => ({ i, title: n.title, content: n.content || "" }));
    // Títulos chegam em inglês do buscador: a IA devolve também o título
    // traduzido para o português, para a mensagem sair 100% em português.
    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "google/gemini-3.7-flash",
        messages: [
          {
            role: "system",
            content:
              "Você é um concierge de investimentos brasileiro escrevendo para investidores iniciantes. " +
              "Para cada notícia, escreva de 2 a 3 frases práticas e orientadas ao investidor, em português, " +
              "sem emoji, sem travessão, sem jargão. Não se limite a resumir o fato: diga o que a notícia significa, " +
              "como ela pode afetar os mercados (cripto, dólar, bolsa) e qual o impacto ou ponto de atenção " +
              "para quem está investindo agora. Seja específico e nunca dê recomendação de compra ou venda. " +
              "Traduza também o título para o português do Brasil, de forma natural e curta. " +
              "Tudo deve estar em português: nunca deixe título ou resumo em inglês. " +
              "Responda APENAS um JSON no formato " +
              '{"items":[{"i":0,"titulo":"...","summary":"..."}]}',

          },
          { role: "user", content: JSON.stringify(payload) },
        ],
      }),
    });
    if (!res.ok) {
      console.error("[morning-call] AI summarize failed:", res.status);
      return fallback();
    }
    const json = await res.json();
    const raw = String(json?.choices?.[0]?.message?.content || "");
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return fallback();
    const parsed = JSON.parse(match[0]);
    const byIndex = new Map<number, { summary: string; titulo: string }>();
    for (const it of parsed?.items || []) {
      byIndex.set(Number(it.i), {
        summary: String(it.summary || "").trim(),
        titulo: String(it.titulo || "").trim(),
      });
    }
    return news.map((n, i) => {
      const got = byIndex.get(i);
      return {
        ...n,
        title: got?.titulo || n.title,
        summary: got?.summary || "",
      };
    });
  } catch (e) {
    console.error("[morning-call] AI summarize error:", e);
    return fallback();
  }
}


// Variação de 24h por símbolo (percentual), preenchida junto com os preços.
const changes24h: Record<string, number> = {};

async function fetchPrices(tokens: string[]): Promise<Record<string, number>> {
  const mints = tokens
    .map((t) => MINT_MAP[t.toUpperCase()])
    .filter(Boolean);
  if (!mints.length) return {};

  const mintToSymbol = Object.fromEntries(
    Object.entries(MINT_MAP).map(([s, m]) => [m, s])
  );
  const prices: Record<string, number> = {};

  // Jupiter Price API v3 aceita no máximo 50 ids por chamada.
  for (let i = 0; i < mints.length; i += 50) {
    const chunk = mints.slice(i, i + 50);
    try {
      const res = await fetch(`https://lite-api.jup.ag/price/v3?ids=${chunk.join(",")}`);
      if (!res.ok) {
        console.error("[morning-call] Jupiter price error:", res.status);
        continue;
      }
      const json = await res.json();
      for (const [mint, data] of Object.entries(json || {}) as any) {
        const symbol = mintToSymbol[mint];
        const price = Number(data?.usdPrice ?? data?.price);
        if (symbol && price > 0) {
          prices[symbol] = price;
          const change = Number(data?.priceChange24h);
          if (Number.isFinite(change)) changes24h[symbol] = change;
        }
      }
    } catch (e) {
      console.error("[morning-call] Jupiter price fetch failed:", e);
    }
  }
  return prices;
}

function pct(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return "";
  const sign = value >= 0 ? "+" : "";
  return ` (${sign}${value.toFixed(2)}% em 24h)`;
}



async function fetchBrlRate(): Promise<number> {
  // Cascata real de fontes (sem valor fixo, que deixava a cotação errada).
  return await fetchUsdBrlRate();
}

async function sendWhatsApp(
  supabaseUrl: string,
  anonKey: string,
  phone: string,
  message: string,
  userId: string | null
) {
  try {
    await fetch(`${supabaseUrl}/functions/v1/send-whatsapp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
        "x-internal-secret": Deno.env.get("INTERNAL_SECRET") ?? "",
      },
      body: JSON.stringify({
        phone,
        message,
        type: "morning_call",
        userId,
      }),
    });
  } catch (e) {
    console.error("Failed to send WhatsApp:", e);
  }
}

async function sendTelegram(
  supabaseUrl: string,
  anonKey: string,
  chatId: number,
  message: string
) {
  try {
    await fetch(`${supabaseUrl}/functions/v1/telegram-send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
        "x-internal-secret": Deno.env.get("INTERNAL_SECRET") ?? "",
      },
      body: JSON.stringify({ chatId, message, parseMode: "Markdown" }),
    });
  } catch (e) {
    console.error("Failed to send Telegram:", e);
  }
}


function buildQuotes(prices: Record<string, number>, brlRate: number, tokens: string[]): string {
  const seen = new Set<string>();
  const lines: string[] = [];
  // Principais moedas primeiro, depois as de interesse do usuário.
  // Limite de 6 linhas para a mensagem continuar legível no WhatsApp.
  for (const raw of [...CORE_TOKENS, ...tokens]) {
    const token = raw.toUpperCase();
    if (seen.has(token)) continue;
    seen.add(token);
    const price = prices[token];
    if (!price) continue;
    // Sem câmbio confiável, mostramos em dólar em vez de um valor em reais errado.
    const value = brlRate > 0 ? `R$ ${brl(price * brlRate)}` : `US$ ${brl(price)}`;
    lines.push(`• ${label(token)}: ${value}${pct(changes24h[token])}`);
    if (lines.length >= 6) break;
  }
  return lines.join("\n");
}

// deno-lint-ignore no-explicit-any
function positionRows(positions: any): Array<{ name: string; valueBrl: number; yieldBrl: number }> {
  const rows: Array<{ name: string; valueBrl: number; yieldBrl: number }> = [];
  if (!positions) return rows;

  for (const p of positions.staking || []) {
    rows.push({
      name: p.type === "premium" ? "Jito Staked SOL" : "BlazeStake SOL",
      valueBrl: Number(p.valueBrl || 0),
      yieldBrl: Number(p.earningsBrl || 0),
    });
  }
  for (const p of positions.liquidity || []) {
    rows.push({
      name: `Liquidez ${p.pool}`,
      valueBrl: Number(p.valueBrl || 0),
      yieldBrl: Number(p.earningsBrl || 0),
    });
  }
  for (const p of positions.farming || []) {
    rows.push({ name: `Farming ${p.pool}`, valueBrl: Number(p.valueBrl || 0), yieldBrl: 0 });
  }
  for (const p of positions.rwa || []) {
    const name = p.productKey === "gold" ? "Ouro digital (PAXG)"
      : p.productKey === "ondo-dr" ? "Dólar rendendo (Ondo USDY)"
      : "Renda real";
    rows.push({ name, valueBrl: Number(p.currentValueBrl || 0), yieldBrl: Number(p.yieldBrl || 0) });
  }
  for (const p of positions.lending || []) {
    rows.push({ name: `Empréstimo ${p.token}`, valueBrl: Number(p.valueBrl || 0), yieldBrl: 0 });
  }
  return rows.filter((r) => r.valueBrl > 0.01);
}

/**
 * Bloco pessoal: saldo total, tokens na carteira com variação de 24h
 * e as posições abertas com o rendimento acumulado.
 */
// deno-lint-ignore no-explicit-any
function buildPortfolioBlock(
  snapshot: any,
  prices: Record<string, number>,
  brlRate: number,
): string {
  if (!snapshot || snapshot.walletStatus !== "connected") return "";

  const parts: string[] = [];
  const totalBrl = Number(snapshot?.portfolioTotals?.totalBrl || 0);
  if (totalBrl > 0) parts.push(`\n\nSeu saldo total: *R$ ${brl(totalBrl)}*`);

  const holdings: Array<{ symbol: string; valueBrl: number }> = [];
  const solBalance = Number(snapshot.solBalance || 0);
  if (solBalance > 0 && prices.SOL) {
    holdings.push({ symbol: "SOL", valueBrl: solBalance * prices.SOL * brlRate });
  }
  for (const t of snapshot.tokens || []) {
    const symbol = String(t.symbol || "").toUpperCase();
    const price = prices[symbol];
    const valueBrl = Number(t.amount || 0) * (price || 0) * brlRate;
    if (!price || valueBrl < 1) continue;
    holdings.push({ symbol, valueBrl });
  }
  holdings.sort((a, b) => b.valueBrl - a.valueBrl);
  if (holdings.length) {
    parts.push(
      "\n\nSeus tokens hoje:\n" +
        holdings
          .slice(0, 6)
          .map((h) => `• ${label(h.symbol)}: R$ ${brl(h.valueBrl)}${pct(changes24h[h.symbol])}`)
          .join("\n")
    );
  }

  const rows = positionRows(snapshot.positions);
  if (rows.length) {
    parts.push(
      "\n\nSeus investimentos:\n" +
        rows
          .slice(0, 6)
          .map((r) => {
            const sign = r.yieldBrl >= 0 ? "+" : "-";
            const yieldTxt = Math.abs(r.yieldBrl) >= 0.01
              ? ` (${sign}R$ ${brl(Math.abs(r.yieldBrl))} de rendimento)`
              : "";
            return `• ${r.name}: R$ ${brl(r.valueBrl)}${yieldTxt}`;
          })
          .join("\n")
    );
  }

  return parts.join("");
}

function buildNewsBlock(news: NewsItem[]): string {
  if (!news.length) return "";
  return (
    "\n\nO que importa hoje:\n\n" +
    news
      .map((n) => {
        const resumo = (n.summary || "").trim();
        return `*${n.title}*\n${resumo ? `${resumo}\n` : ""}${n.url}`;
      })
      .join("\n\n")
  );
}


function buildMorningCallMessage(
  prices: Record<string, number>,
  brlRate: number,
  tokens: string[],
  news: NewsItem[],
  // deno-lint-ignore no-explicit-any
  snapshot?: any,
): string {
  const dateStr = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  let msg = `*Morning Call Whaile*\n${dateStr}\n\nMercado agora:\n`;
  msg += buildQuotes(prices, brlRate, tokens);
  msg += `\n• Dólar: R$ ${brl(brlRate)}`;
  msg += buildPortfolioBlock(snapshot, prices, brlRate);
  msg += buildNewsBlock(news);
  msg += `\n\nQualquer coisa, é só me chamar por aqui.`;
  return msg;
}

function buildWeeklyReportMessage(
  prices: Record<string, number>,
  brlRate: number,
  tokens: string[],
  news: NewsItem[],
  // deno-lint-ignore no-explicit-any
  snapshot?: any,
): string {
  const dateStr = new Date().toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  let msg = `*Resumo Semanal Whaile*\n${dateStr}\n\nOnde os preços fecharam a semana:\n`;
  msg += buildQuotes(prices, brlRate, tokens);
  msg += `\n• Dólar: R$ ${brl(brlRate)}`;
  msg += buildPortfolioBlock(snapshot, prices, brlRate);
  msg += buildNewsBlock(news);
  msg += `\n\nSe quiser revisar sua carteira, me chama por aqui.`;
  return msg;
}


serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Cron chama sem segredo hoje; enquanto isso limitamos por IP para evitar abuso.
  const machine = requireMachineCaller(req, corsHeaders);
  if (machine) {
    const guard = rateLimit(req, corsHeaders, { name: "morning-call", limit: 4, windowMs: 300_000 });
    if (guard) return guard;
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Current time in BRT (UTC-3)
    const now = new Date();
    const brtHour = (now.getUTCHours() - 3 + 24) % 24;
    const brtMinute = now.getUTCMinutes();
    const brtDay = new Date(now.getTime() - 3 * 60 * 60 * 1000).getDay(); // 0=Sunday

    console.log(`[morning-call] BRT time: ${brtHour}:${brtMinute}, day: ${brtDay}`);

    // Fetch all active preferences
    const { data: prefs, error: prefsError } = await supabaseAdmin
      .from("alfred_preferences")
      .select("*");

    if (prefsError) {
      console.error("Error fetching preferences:", prefsError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch preferences" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!prefs?.length) {
      return new Response(
        JSON.stringify({ message: "No preferences configured", sent: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Collect all unique tokens needed
    const allTokens = new Set<string>(CORE_TOKENS);
    for (const pref of prefs) {
      const tokens = pref.tokens_of_interest || ["BTC", "ETH", "SOL"];
      tokens.forEach((t: string) => allTokens.add(t.toUpperCase()));
    }

    // Fetch prices and BRL rate once
    const prices = await fetchPrices([...allTokens]);
    const brlRate = await fetchBrlRate();
    const [rawDailyNews, rawWeeklyNews] = await Promise.all([
      fetchNews(2, 3),
      fetchNews(7, 4),
    ]);
    const [dailyNews, weeklyNews] = await Promise.all([
      summarizeNews(rawDailyNews),
      summarizeNews(rawWeeklyNews),
    ]);


    let morningCallsSent = 0;
    let weeklyReportsSent = 0;

    for (const pref of prefs) {
      const tokens = pref.tokens_of_interest || ["BTC", "ETH", "SOL"];

      // Get user's WhatsApp number AND telegram connection
      const [{ data: profile }, { data: tgConn }] = await Promise.all([
        supabaseAdmin
          .from("profiles")
          .select("whatsapp_number, wallet_address")
          .eq("user_id", pref.user_id)
          .single(),
        supabaseAdmin
          .from("telegram_connections")
          .select("telegram_chat_id")
          .eq("user_id", pref.user_id)
          .eq("is_active", true)
          .maybeSingle(),
      ]);

      // Foto financeira do usuário (mesmo motor do Whaile do site).
      let snapshot: unknown = null;
      if (profile?.wallet_address) {
        try {
          snapshot = await buildServerSnapshot(supabaseAdmin, profile.wallet_address);
        } catch (e) {
          console.error("[morning-call] snapshot falhou:", e);
        }
      }

      const tgEnabled = pref.telegram_enabled !== false;
      const tgChatId = tgConn?.telegram_chat_id;

      // Morning Call check — match hour, within 30min window of the configured minute
      if (
        pref.morning_call_enabled &&
        brtHour === pref.morning_call_hour &&
        Math.abs(brtMinute - (pref.morning_call_minute || 0)) < 30
      ) {
        const message = buildMorningCallMessage(prices, brlRate, tokens, dailyNews, snapshot);
        if (profile?.whatsapp_number) {
          await sendWhatsApp(supabaseUrl, anonKey, profile.whatsapp_number, message, pref.user_id);
        }
        if (tgChatId && tgEnabled && pref.telegram_morning_call !== false) {
          await sendTelegram(supabaseUrl, anonKey, tgChatId, message);
        }
        morningCallsSent++;
        console.log(`[morning-call] Sent to ${pref.user_id}`);
      }

      // Weekly Report check — match day and send at 10:00 BRT
      if (
        pref.weekly_report_enabled &&
        brtDay === (pref.weekly_report_day ?? 0) &&
        brtHour === 10 &&
        brtMinute < 30
      ) {
        const message = buildWeeklyReportMessage(prices, brlRate, tokens, weeklyNews, snapshot);
        if (profile?.whatsapp_number) {
          await sendWhatsApp(supabaseUrl, anonKey, profile.whatsapp_number, message, pref.user_id);
        }
        if (tgChatId && tgEnabled && pref.telegram_weekly_report !== false) {
          await sendTelegram(supabaseUrl, anonKey, tgChatId, message);
        }
        weeklyReportsSent++;
        console.log(`[morning-call] Weekly report sent to ${pref.user_id}`);
      }
    }


    return new Response(
      JSON.stringify({
        message: `Morning calls: ${morningCallsSent}, Weekly reports: ${weeklyReportsSent}`,
        morningCallsSent,
        weeklyReportsSent,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("morning-call error:", e);
    return new Response(
      JSON.stringify({ error: (e as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
