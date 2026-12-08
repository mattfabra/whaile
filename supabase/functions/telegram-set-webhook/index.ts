// One-shot helper to register/check the Telegram webhook URL.
// Call from the browser/curl: GET ?action=set | ?action=info | ?action=delete
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { requireMachineCaller } from "../_shared/guard.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret, x-internal-secret",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // Ferramenta de operação: registrar/apagar o webhook do bot só com segredo
  // interno (x-internal-secret ou x-cron-secret).
  const denied = requireMachineCaller(req, corsHeaders);
  if (denied) return denied;

  try {
    const token = Deno.env.get("TELEGRAM_BOT_TOKEN");
    if (!token) {
      return new Response(JSON.stringify({ error: "TELEGRAM_BOT_TOKEN missing" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const url = new URL(req.url);
    const action = url.searchParams.get("action") || "info";

    let endpoint = "";
    let body: any = null;

    if (action === "set") {
      // Derive the same secret token that telegram-webhook expects
      const secretBytes = new TextEncoder().encode(`telegram-webhook:${token}`);
      const digest = await crypto.subtle.digest("SHA-256", secretBytes);
      const secretToken = btoa(String.fromCharCode(...new Uint8Array(digest)))
        .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");

      endpoint = `https://api.telegram.org/bot${token}/setWebhook`;
      body = {
        url: `${supabaseUrl}/functions/v1/telegram-webhook`,
        allowed_updates: ["message", "edited_message", "callback_query"],
        drop_pending_updates: true,
        secret_token: secretToken,
      };
    } else if (action === "delete") {
      endpoint = `https://api.telegram.org/bot${token}/deleteWebhook`;
      body = { drop_pending_updates: true };
    } else {
      endpoint = `https://api.telegram.org/bot${token}/getWebhookInfo`;
    }

    const res = await fetch(endpoint, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();

    return new Response(JSON.stringify({ action, data }, null, 2), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
