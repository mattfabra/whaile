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
      console.log(`No user found for phone ${senderPhone} - starting WhatsApp onboarding`);
      await handleOnboarding(supabaseAdmin, senderPhone, messageText);
      return new Response(JSON.stringify({ ok: true, onboarding: true }), {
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
      alfredReply = "Desculpe, estou com dificuldades no momento. Tente novamente em alguns instantes. 🐳";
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

const APP_URL = "https://whaile.com.br";

function newToken(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
}

function looksLikeName(text: string): boolean {
  const t = text.trim();
  return t.length >= 2 && t.length <= 40 && /^[\p{L}\s'.-]+$/u.test(t);
}

// deno-lint-ignore no-explicit-any
async function handleOnboarding(admin: any, phone: string, messageText: string) {
  const { data: existing } = await admin
    .from("whatsapp_onboarding_sessions")
    .select("id, token, display_name, step, status, expires_at")
    .eq("phone", phone)
    .neq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // No session yet -> greet and ask for the name
  if (!existing || new Date(existing.expires_at).getTime() < Date.now()) {
    const token = newToken();
    await admin.from("whatsapp_onboarding_sessions").insert({
      phone,
      token,
      step: "awaiting_name",
      status: "pending",
    });
    await sendWhatsAppReply(
      phone,
      "Olá! Sou o Alfred, concierge de investimentos da Whaile.\n\n" +
        "Posso abrir sua conta agora mesmo por aqui. Em menos de 2 minutos você já pode investir em dólar rendendo, ouro digital, ações tokenizadas e mais — tudo em reais.\n\n" +
        "Para começar: como você se chama?"
    );
    return;
  }

  if (existing.step === "awaiting_name") {
    if (!looksLikeName(messageText)) {
      await sendWhatsAppReply(phone, "Me diga só o seu primeiro nome, por favor. Exemplo: Matheus");
      return;
    }
    const displayName = messageText.trim().split(/\s+/)[0];
    await admin
      .from("whatsapp_onboarding_sessions")
      .update({ display_name: displayName, step: "awaiting_signup", updated_at: new Date().toISOString() })
      .eq("id", existing.id);

    await sendWhatsAppReply(
      phone,
      `Prazer, ${displayName}.\n\n` +
        "Agora falta só criar sua carteira segura (leva 1 minuto e é protegida por criptografia — só você tem acesso).\n\n" +
        `Toque no link para finalizar:\n${APP_URL}/?wa=${existing.token}\n\n` +
        "Assim que terminar, eu te aviso por aqui e já podemos começar."
    );
    return;
  }

  // awaiting_signup -> resend link
  await sendWhatsAppReply(
    phone,
    `${existing.display_name ? existing.display_name + ", f" : "F"}alta só finalizar a criação da sua carteira:\n${APP_URL}/?wa=${existing.token}\n\n` +
      "Depois disso eu cuido do resto por aqui."
  );
}
