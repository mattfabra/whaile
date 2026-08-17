// Send a message via Telegram Bot API. Internal helper used by schedulers and the connect flow.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

import { buildCorsHeaders } from "../_shared/cors.ts";
import { requireCaller, allowRate, clientKey } from "../_shared/guard.ts";

interface InlineButton {
  text: string;
  url?: string;
  callback_data?: string;
}

async function sendTelegramMessage(
  token: string,
  chatId: number | string,
  text: string,
  opts?: { parseMode?: "Markdown" | "HTML" | "MarkdownV2"; buttons?: InlineButton[][] }
) {
  const body: any = {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
  };
  if (opts?.parseMode) body.parse_mode = opts.parseMode;
  if (opts?.buttons) {
    body.reply_markup = { inline_keyboard: opts.buttons };
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  return { ok: res.ok && data.ok, data, status: res.status };
}

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const caller = await requireCaller(req);
    if (!caller) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const rateKey = caller.kind === "user" ? `user:${caller.userId}` : clientKey(req, "tg");
    if (caller.kind !== "internal" && !allowRate(rateKey, 20, 60_000)) {
      return new Response(
        JSON.stringify({ error: "Rate limit exceeded" }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
    if (!token) {
      return new Response(
        JSON.stringify({ error: "TELEGRAM_BOT_TOKEN not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { chatId, message, parseMode, buttons } = await req.json();
    const validChat = typeof chatId === "number" || (typeof chatId === "string" && /^-?\d{1,20}$/.test(chatId));
    if (!validChat || typeof message !== "string" || message.length < 1 || message.length > 4000) {
      return new Response(
        JSON.stringify({ error: "chatId and message are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const result = await sendTelegramMessage(token, chatId, message, {
      parseMode: parseMode || "Markdown",
      buttons,
    });

    return new Response(
      JSON.stringify({ success: result.ok, result: result.data }),
      { status: result.ok ? 200 : 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("telegram-send error:", e);
    return new Response(
      JSON.stringify({ error: (e as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

export { sendTelegramMessage };
