import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function formatPhone(phone: string): string {
  return phone.replace(/[^0-9]/g, "");
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Validate Z-API webhook token. Configure the same token in the Z-API dashboard
  // and store it as ZAPI_WEBHOOK_TOKEN in edge function secrets.
  const expectedToken = Deno.env.get("ZAPI_WEBHOOK_TOKEN");
  if (!expectedToken) {
    console.error("ZAPI_WEBHOOK_TOKEN not configured — rejecting webhook");
    return new Response(
      JSON.stringify({ error: "Webhook not configured" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
  const providedToken =
    req.headers.get("x-zapi-token") ||
    req.headers.get("client-token") ||
    req.headers.get("x-webhook-token");
  if (providedToken !== expectedToken) {
    console.warn("Rejected webhook — invalid or missing Z-API token header");
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    const body = await req.json();
    console.log("WhatsApp webhook received:", JSON.stringify(body).slice(0, 500));

    // Z-API sends different event types - we only care about received messages
    // Z-API format: { phone, text, ... } or { message: { phone, body, ... } }
    let senderPhone = "";
    let messageText = "";

    // Handle Z-API "on-message-received" format
    if (body.phone && (body.text?.message || body.text)) {
      senderPhone = formatPhone(body.phone);
      messageText = typeof body.text === "string" ? body.text : body.text?.message || "";
    } else if (body.message) {
      senderPhone = formatPhone(body.message.phone || body.phone || "");
      messageText = body.message.body || body.message.text || "";
    } else if (body.text && body.phone) {
      senderPhone = formatPhone(body.phone);
      messageText = body.text;
    }

    if (!senderPhone || !messageText) {
      console.log("No valid message data, ignoring webhook event");
      return new Response(JSON.stringify({ ok: true, ignored: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`Message from ${senderPhone}: "${messageText}"`);

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Look up user by WhatsApp number
    const { data: profiles } = await supabaseAdmin
      .from("profiles")
      .select("user_id, display_name, username, wallet_address, whatsapp_number")
      .or(`whatsapp_number.eq.${senderPhone},whatsapp_number.eq.55${senderPhone}`);

    let profile = profiles?.[0];

    // Also try without country code
    if (!profile && senderPhone.startsWith("55")) {
      const withoutCC = senderPhone.slice(2);
      const { data: p2 } = await supabaseAdmin
        .from("profiles")
        .select("user_id, display_name, username, wallet_address, whatsapp_number")
        .eq("whatsapp_number", withoutCC);
      profile = p2?.[0];
    }

    if (!profile) {
      console.log(`No user found for phone ${senderPhone}`);
      await sendWhatsAppReply(
        senderPhone,
        "Número não cadastrado na Whaile. Acesse a plataforma para conectar seu WhatsApp. 🐋"
      );
      return new Response(JSON.stringify({ ok: true, unregistered: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`User found: ${profile.user_id} (${profile.display_name || profile.username})`);

    // Forward message to Alfred with channel: "whatsapp"
    const alfredUrl = `${supabaseUrl}/functions/v1/alfred-chat`;
    const alfredResponse = await fetch(alfredUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${Deno.env.get("SUPABASE_ANON_KEY") || serviceRoleKey}`,
      },
      body: JSON.stringify({
        message: messageText,
        walletAddress: profile.wallet_address || undefined,
        userId: profile.user_id,
        channel: "whatsapp",
        userProfile: {
          userName: profile.display_name || profile.username || "Usuário",
          userLevel: "iniciante",
        },
      }),
    });

    // Parse SSE stream to get full response
    let alfredReply = "";
    if (alfredResponse.ok && alfredResponse.body) {
      const reader = alfredResponse.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, newlineIndex);
          buffer = buffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            if (parsed.fullText) alfredReply = parsed.fullText;
          } catch { /* skip */ }
        }
      }
    } else {
      console.error("Alfred-chat error:", alfredResponse.status);
      alfredReply = "Desculpe, estou com dificuldades no momento. Tente novamente em alguns instantes. 🐋";
    }

    // Clean markdown from response for WhatsApp
    alfredReply = cleanForWhatsApp(alfredReply);

    // Check if Alfred generated a pending operation (confirmation link)
    // The alfred-chat function with channel=whatsapp will include a link in the response
    // We just forward the cleaned response

    // Send reply via Z-API
    await sendWhatsAppReply(senderPhone, alfredReply);

    return new Response(JSON.stringify({ ok: true, replied: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("whatsapp-webhook error:", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function cleanForWhatsApp(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, "*$1*") // bold markdown → WhatsApp bold
    .replace(/#{1,6}\s/g, "") // remove heading markers
    .replace(/```[\s\S]*?```/g, "") // remove code blocks
    .replace(/`([^`]+)`/g, "$1") // remove inline code
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // [text](url) → text
    .trim();
}

async function sendWhatsAppReply(phone: string, message: string) {
  const ZAPI_INSTANCE_ID = Deno.env.get("ZAPI_INSTANCE_ID");
  const ZAPI_TOKEN = Deno.env.get("ZAPI_TOKEN");

  if (!ZAPI_INSTANCE_ID || !ZAPI_TOKEN) {
    console.error("Z-API credentials not configured for reply");
    return;
  }

  const zapiUrl = `https://api.z-api.io/instances/${ZAPI_INSTANCE_ID}/token/${ZAPI_TOKEN}/send-text`;

  try {
    const resp = await fetch(zapiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, message }),
    });
    const result = await resp.json();
    console.log(`Reply sent to ${phone}:`, result);
  } catch (e) {
    console.error("Z-API send error:", e);
  }
}
