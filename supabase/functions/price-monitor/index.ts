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

async function fetchPrices(): Promise<Record<string, number>> {
  const mintIds = Object.values(MINT_MAP).join(",");
  const res = await fetch(`https://api.jup.ag/price/v2?ids=${mintIds}`);
  if (!res.ok) return {};
  const json = await res.json();
  const mintToSymbol = Object.fromEntries(Object.entries(MINT_MAP).map(([s, m]) => [m, s]));
  const prices: Record<string, number> = {};
  for (const [mint, data] of Object.entries(json.data || {}) as any) {
    const symbol = mintToSymbol[mint];
    if (symbol && data?.price) {
      prices[symbol] = Number(data.price);
    }
  }
  return prices;
}

async function sendWhatsApp(phone: string, message: string, userId: string | null, walletAddress: string) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const internalSecret = Deno.env.get("INTERNAL_SECRET") || "";

  try {
    await fetch(`${supabaseUrl}/functions/v1/send-whatsapp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${anonKey}`,
        "x-internal-secret": internalSecret,
      },
      body: JSON.stringify({ phone, message, type: "order", userId, walletAddress }),
    });
  } catch (e) {
    console.error("Failed to send WhatsApp:", e);
  }
}

async function sendTelegram(chatId: number, message: string, order: any) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const internalSecret = Deno.env.get("INTERNAL_SECRET") || "";
  const appUrl = "https://whaile.com.br";

  const buttons = order.type === "swap"
    ? [[{ text: "🐋 Abrir na Whaile", url: `${appUrl}/?action=swap&from=${encodeURIComponent(order.from_token || "")}&to=${encodeURIComponent(order.to_token || "")}&amount=${order.amount || ""}` }]]
    : undefined;

  try {
    await fetch(`${supabaseUrl}/functions/v1/telegram-send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
        "x-internal-secret": internalSecret,
      },
      body: JSON.stringify({ chatId, message, parseMode: "Markdown", buttons }),
    });
  } catch (e) {
    console.error("Failed to send Telegram:", e);
  }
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

    if (!orders?.length) {
      return new Response(JSON.stringify({ message: "No active orders", processed: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch current prices
    const prices = await fetchPrices();
    let triggered = 0;

    // Fetch USD/BRL rate
    let brlRate = 5.70;
    try {
      const brlRes = await fetch("https://economia.awesomeapi.com.br/json/last/USD-BRL");
      if (brlRes.ok) {
        const brlJson = await brlRes.json();
        brlRate = Number(brlJson?.USDBRL?.bid) || 5.70;
      }
    } catch {}

    for (const order of orders) {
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

    return new Response(
      JSON.stringify({ message: `Processed ${orders.length} orders, ${triggered} triggered` }),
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
