import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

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
};

async function fetchPrices(tokens: string[]): Promise<Record<string, number>> {
  const mints = tokens
    .map((t) => MINT_MAP[t.toUpperCase()])
    .filter(Boolean);
  if (!mints.length) return {};

  const res = await fetch(`https://api.jup.ag/price/v2?ids=${mints.join(",")}`);
  if (!res.ok) return {};
  const json = await res.json();

  const mintToSymbol = Object.fromEntries(
    Object.entries(MINT_MAP).map(([s, m]) => [m, s])
  );
  const prices: Record<string, number> = {};
  for (const [mint, data] of Object.entries(json.data || {}) as any) {
    const symbol = mintToSymbol[mint];
    if (symbol && data?.price) prices[symbol] = Number(data.price);
  }
  return prices;
}

async function fetchBrlRate(): Promise<number> {
  try {
    const res = await fetch("https://economia.awesomeapi.com.br/json/last/USD-BRL");
    if (res.ok) {
      const json = await res.json();
      return Number(json?.USDBRL?.bid) || 5.70;
    }
  } catch {}
  return 5.70;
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
        "x-internal-secret": Deno.env.get("INTERNAL_SECRET") || "",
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
        "x-internal-secret": Deno.env.get("INTERNAL_SECRET") || "",
      },
      body: JSON.stringify({ chatId, message, parseMode: "Markdown" }),
    });
  } catch (e) {
    console.error("Failed to send Telegram:", e);
  }
}


function buildMorningCallMessage(
  prices: Record<string, number>,
  brlRate: number,
  tokens: string[]
): string {
  const now = new Date();
  const dateStr = now.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  let msg = `☀️ *Morning Call Whaile*\n${dateStr}\n\n`;

  for (const token of tokens) {
    const price = prices[token.toUpperCase()];
    if (price) {
      const brl = (price * brlRate).toFixed(2);
      msg += `• *${token.toUpperCase()}*: $${price.toFixed(2)} (R$ ${brl})\n`;
    }
  }

  msg += `\n💱 Dólar: R$ ${brlRate.toFixed(2)}`;
  msg += `\n\n_Enviado pelo Alfred 🐋_`;

  return msg;
}

function buildWeeklyReportMessage(
  prices: Record<string, number>,
  brlRate: number,
  tokens: string[]
): string {
  const now = new Date();
  const dateStr = now.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  let msg = `📊 *Resumo Semanal Whaile*\n${dateStr}\n\n`;

  for (const token of tokens) {
    const price = prices[token.toUpperCase()];
    if (price) {
      const brl = (price * brlRate).toFixed(2);
      msg += `• *${token.toUpperCase()}*: $${price.toFixed(2)} (R$ ${brl})\n`;
    }
  }

  msg += `\n💱 Dólar: R$ ${brlRate.toFixed(2)}`;
  msg += `\n\n_Resumo semanal gerado pelo Alfred 🐋_`;

  return msg;
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Require CRON_SECRET for scheduler-triggered calls.
  const cronSecret = Deno.env.get("CRON_SECRET");
  const callerSecret = req.headers.get("x-cron-secret");
  if (!cronSecret || callerSecret !== cronSecret) {
    return new Response(
      JSON.stringify({ error: "Forbidden" }),
      { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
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
    const allTokens = new Set<string>();
    for (const pref of prefs) {
      const tokens = pref.tokens_of_interest || ["BTC", "ETH", "SOL"];
      tokens.forEach((t: string) => allTokens.add(t.toUpperCase()));
    }

    // Fetch prices and BRL rate once
    const prices = await fetchPrices([...allTokens]);
    const brlRate = await fetchBrlRate();

    let morningCallsSent = 0;
    let weeklyReportsSent = 0;

    for (const pref of prefs) {
      const tokens = pref.tokens_of_interest || ["BTC", "ETH", "SOL"];

      // Get user's WhatsApp number AND telegram connection
      const [{ data: profile }, { data: tgConn }] = await Promise.all([
        supabaseAdmin
          .from("profiles")
          .select("whatsapp_number")
          .eq("user_id", pref.user_id)
          .single(),
        supabaseAdmin
          .from("telegram_connections")
          .select("telegram_chat_id")
          .eq("user_id", pref.user_id)
          .eq("is_active", true)
          .maybeSingle(),
      ]);

      const tgEnabled = pref.telegram_enabled !== false;
      const tgChatId = tgConn?.telegram_chat_id;

      // Morning Call check — match hour, within 30min window of the configured minute
      if (
        pref.morning_call_enabled &&
        brtHour === pref.morning_call_hour &&
        Math.abs(brtMinute - (pref.morning_call_minute || 0)) < 30
      ) {
        const message = buildMorningCallMessage(prices, brlRate, tokens);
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
        const message = buildWeeklyReportMessage(prices, brlRate, tokens);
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
