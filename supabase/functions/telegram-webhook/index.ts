// Telegram webhook — receives ALL bot messages.
// Routes:
//   /start CODIGO  -> binds telegram_chat_id to user via telegram_pairing_codes
//   /start         -> instructs user to generate a code in the app
//   /portfolio | /precos | /alertas | /ajuda -> quick answers
//   anything else  -> forwards to alfred-chat with the user's full context
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
};

const BOT_USERNAME = Deno.env.get("TELEGRAM_BOT_USERNAME") || "whaile_alfred_bot";

// Derive a stable webhook secret from the bot token, so telegram-set-webhook
// and telegram-webhook compute the exact same value without an extra env var.
async function deriveWebhookSecret(botToken: string): Promise<string> {
  const data = new TextEncoder().encode(`telegram-webhook:${botToken}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function safeEqual(a: string | null, b: string): boolean {
  if (!a || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sendMessage(token: string, chatId: number, text: string, parseMode: "Markdown" | "HTML" = "Markdown") {
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: parseMode,
      disable_web_page_preview: true,
    }),
  });
}

async function handleStart(
  supabaseAdmin: any,
  botToken: string,
  chatId: number,
  from: { id: number; username?: string; first_name?: string },
  code: string | null
) {
  // No code → instruction
  if (!code) {
    await sendMessage(
      botToken,
      chatId,
      `🐋 *Olá! Eu sou o Alfred, seu assistente da Whaile.*

Para conectar sua conta:

1. Abra a Whaile
2. Vá em *Configurações → Telegram*
3. Clique em *Conectar Telegram*
4. Use o link gerado ou cole o código aqui com /start CÓDIGO`
    );
    return;
  }

  // Validate code
  const { data: pairing } = await supabaseAdmin
    .from("telegram_pairing_codes")
    .select("*")
    .eq("code", code.trim())
    .eq("consumed", false)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (!pairing) {
    await sendMessage(
      botToken,
      chatId,
      "❌ Código inválido ou expirado.\n\nGere um novo código na Whaile em *Configurações → Telegram*."
    );
    return;
  }

  // Upsert connection
  const { error: connErr } = await supabaseAdmin.from("telegram_connections").upsert(
    {
      user_id: pairing.user_id,
      telegram_chat_id: chatId,
      telegram_username: from.username || null,
      telegram_first_name: from.first_name || null,
      is_active: true,
      connected_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  if (connErr) {
    console.error("[telegram-webhook] connection upsert error", connErr);
    await sendMessage(botToken, chatId, "❌ Erro ao conectar. Tente novamente em alguns segundos.");
    return;
  }

  // Mark code consumed
  await supabaseAdmin.from("telegram_pairing_codes").update({ consumed: true }).eq("id", pairing.id);

  // Cache on profile for fast UI checks
  await supabaseAdmin
    .from("profiles")
    .update({ telegram_chat_id: chatId, telegram_username: from.username || null })
    .eq("user_id", pairing.user_id);

  await sendMessage(
    botToken,
    chatId,
    `✅ *Conectado com sucesso!*

A partir de agora você recebe:
☀️ Morning Call diário
📊 Resumo semanal
🎯 Alertas de preço
💬 Pode me mandar mensagens a qualquer hora — sou o mesmo Alfred do app.

Digite /ajuda para ver os comandos.`
  );
}

async function handleQuickCommand(
  supabaseAdmin: any,
  botToken: string,
  chatId: number,
  command: string
) {
  // Look up user via chat_id
  const { data: conn } = await supabaseAdmin
    .from("telegram_connections")
    .select("user_id")
    .eq("telegram_chat_id", chatId)
    .eq("is_active", true)
    .maybeSingle();

  if (!conn) {
    await sendMessage(
      botToken,
      chatId,
      "❌ Você ainda não conectou sua conta Whaile.\n\nUse /start para começar."
    );
    return true;
  }

  if (command === "/ajuda" || command === "/help") {
    await sendMessage(
      botToken,
      chatId,
      `*Comandos disponíveis:*

/portfolio — seu portfólio agora
/precos — cotações rápidas
/alertas — seus alertas ativos
/ajuda — esta mensagem

Ou mande qualquer pergunta — eu respondo como no app! 🐋`
    );
    return true;
  }

  // For /portfolio /precos /alertas → forward to alfred-chat as if user typed it
  return false;
}

async function forwardToAlfred(
  supabaseUrl: string,
  anonKey: string,
  botToken: string,
  chatId: number,
  userId: string,
  text: string
) {
  // Indicate "typing"
  await fetch(`https://api.telegram.org/bot${botToken}/sendChatAction`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, action: "typing" }),
  });

  // Call alfred-chat in streaming mode but accumulate full text.
  // Pass service role key as Bearer so alfred-chat treats this as an internal call.
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const resp = await fetch(`${supabaseUrl}/functions/v1/alfred-chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${serviceRoleKey}`,
      apikey: anonKey,
    },
    body: JSON.stringify({
      message: text,
      userId,
      channel: "telegram",
      conversationHistory: [],
      userProfile: {},
      userAssets: { walletStatus: "disconnected", solBalance: 0, tokens: [] },
    }),
  });

  if (!resp.ok || !resp.body) {
    await sendMessage(botToken, chatId, "❌ Tive um problema ao processar. Tente de novo em alguns segundos.");
    return;
  }

  // Accumulate streaming SSE
  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let fullText = "";
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buf.indexOf("\n")) !== -1) {
      let line = buf.slice(0, idx);
      buf = buf.slice(idx + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (!line.startsWith("data: ")) continue;
      const data = line.slice(6).trim();
      if (data === "[DONE]") break;
      try {
        const parsed = JSON.parse(data);
        if (parsed.token) fullText = parsed.fullText || fullText + parsed.token;
      } catch {}
    }
  }

  // Strip any JSON action blocks (Alfred sometimes embeds {"type":"swap"…} for in-app execution)
  const clean = fullText
    .replace(/```json[\s\S]*?```/g, "")
    .replace(/\{[\s\S]*?"type"\s*:\s*"[a-z_]+"[\s\S]*?\}/g, "")
    .trim() || "✅";

  // Telegram message limit is 4096 chars
  const truncated = clean.length > 3900 ? clean.slice(0, 3900) + "…" : clean;
  await sendMessage(botToken, chatId, truncated);
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  try {
    const botToken = Deno.env.get("TELEGRAM_BOT_TOKEN");
    if (!botToken) {
      console.error("[telegram-webhook] TELEGRAM_BOT_TOKEN missing");
      return new Response("ok"); // Always 200 to Telegram
    }

    // Validate Telegram secret token (set by telegram-set-webhook).
    // Secret is derived deterministically from TELEGRAM_BOT_TOKEN so the same
    // value is computed in both ends without an extra env var.
    const expectedSecret = await deriveWebhookSecret(botToken);
    const actualSecret = req.headers.get("X-Telegram-Bot-Api-Secret-Token");
    if (!safeEqual(actualSecret, expectedSecret)) {
      console.warn("[telegram-webhook] invalid or missing secret token");
      return new Response("Unauthorized", { status: 401 });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    const update = await req.json();
    const message = update.message ?? update.edited_message;
    const chatId: number | undefined = message?.chat?.id;
    const text: string = (message?.text || "").trim();

    if (!chatId || !text) {
      return new Response("ok");
    }

    const from = message.from || {};

    // /start [code]
    if (text.startsWith("/start")) {
      const parts = text.split(/\s+/);
      const code = parts[1] || null;
      await handleStart(supabaseAdmin, botToken, chatId, from, code);
      return new Response("ok");
    }

    // /ajuda
    if (text === "/ajuda" || text === "/help") {
      await handleQuickCommand(supabaseAdmin, botToken, chatId, "/ajuda");
      return new Response("ok");
    }

    // Other commands & free text → forward to Alfred
    const { data: conn } = await supabaseAdmin
      .from("telegram_connections")
      .select("user_id")
      .eq("telegram_chat_id", chatId)
      .eq("is_active", true)
      .maybeSingle();

    if (!conn) {
      await sendMessage(
        botToken,
        chatId,
        "❌ Você ainda não conectou sua conta Whaile.\n\nAbra a Whaile → *Configurações → Telegram* e gere um código, depois envie /start CÓDIGO aqui."
      );
      return new Response("ok");
    }

    await forwardToAlfred(supabaseUrl, anonKey, botToken, chatId, conn.user_id, text);
    return new Response("ok");
  } catch (e) {
    console.error("[telegram-webhook] error:", e);
    return new Response("ok"); // Always 200
  }
});
