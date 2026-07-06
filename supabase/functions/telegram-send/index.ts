// Send a message via Telegram Bot API. Internal helper used by schedulers and the connect flow.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-internal-secret",
};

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
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Internal-only endpoint — require shared secret.
  const internalSecret = Deno.env.get("INTERNAL_SECRET");
  const provided = req.headers.get("x-internal-secret");
  if (!internalSecret || provided !== internalSecret) {
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }


  try {
    const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
    if (!token) {
      return new Response(
        JSON.stringify({ error: "TELEGRAM_BOT_TOKEN not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { chatId, message, parseMode, buttons } = await req.json();
    if (!chatId || !message) {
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
