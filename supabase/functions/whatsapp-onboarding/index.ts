import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sendWhatsApp(phone: string, message: string) {
  const id = Deno.env.get("ZAPI_INSTANCE_ID");
  const token = Deno.env.get("ZAPI_TOKEN");
  if (!id || !token) return;
  try {
    const clientToken = Deno.env.get("ZAPI_CLIENT_TOKEN") || "";
    await fetch(`https://api.z-api.io/instances/${id}/token/${token}/send-text`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(clientToken ? { "Client-Token": clientToken } : {}),
      },
      body: JSON.stringify({ phone, message }),
    });
  } catch (e) {
    console.error("zapi send error", e);
  }
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, token, userId } = await req.json();

    if (typeof token !== "string" || token.length < 8 || token.length > 64) {
      return json({ error: "invalid token" }, 400);
    }
    if (action !== "peek" && action !== "complete") {
      return json({ error: "invalid action" }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const admin = createClient(supabaseUrl, serviceRoleKey);

    const { data: session } = await admin
      .from("whatsapp_onboarding_sessions")
      .select("id, phone, display_name, status, expires_at")
      .eq("token", token)
      .maybeSingle();

    if (!session) return json({ error: "not_found" }, 404);
    if (new Date(session.expires_at).getTime() < Date.now()) {
      return json({ error: "expired" }, 410);
    }

    if (action === "peek") {
      return json({
        phone: session.phone,
        displayName: session.display_name,
        status: session.status,
      });
    }

    // action === "complete"
    if (typeof userId !== "string" || userId.length < 10) {
      return json({ error: "invalid userId" }, 400);
    }

    const { error: profileError } = await admin
      .from("profiles")
      .update({ whatsapp_number: session.phone })
      .eq("user_id", userId);

    if (profileError) {
      console.error("profile update error", profileError);
      return json({ error: profileError.message }, 500);
    }

    await admin
      .from("whatsapp_onboarding_sessions")
      .update({ status: "completed", step: "done", user_id: userId, updated_at: new Date().toISOString() })
      .eq("id", session.id);

    await sendWhatsApp(
      session.phone,
      `Conta criada com sucesso${session.display_name ? `, ${session.display_name}` : ""}. Sou o Whaile, seu concierge de investimentos da Whaile.\n\nA partir de agora você pode pedir tudo por aqui: saldo, rendimentos, comprar, investir ou resgatar. Quer começar vendo seu saldo?`
    );

    return json({ ok: true, phone: session.phone });
  } catch (e) {
    console.error("whatsapp-onboarding error", e);
    return json({ error: (e as Error).message }, 500);
  }
});
