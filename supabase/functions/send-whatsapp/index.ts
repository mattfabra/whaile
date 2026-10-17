import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { requireCaller, allowRate, clientKey } from "../_shared/guard.ts";

function formatPhone(phone: string): string {
  // Remove everything except digits
  return phone.replace(/[^0-9]/g, "");
}

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth: end-user JWT or internal server-to-server secret.
    const caller = await requireCaller(req);
    if (!caller) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const rateKey = caller.kind === "user" ? `user:${caller.userId}` : clientKey(req, "wa");
    if (caller.kind !== "internal" && !allowRate(rateKey, 10, 60_000)) {
      return new Response(
        JSON.stringify({ error: "Rate limit exceeded" }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json().catch(() => null);
    const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
    const message = typeof body?.message === "string" ? body.message : "";
    const type = typeof body?.type === "string" ? body.type.slice(0, 40) : undefined;
    const walletAddress = typeof body?.walletAddress === "string" ? body.walletAddress.slice(0, 64) : null;
    // Never trust a client-supplied user id: bind to the authenticated caller.
    const userId = caller.kind === "user"
      ? caller.userId
      : (typeof body?.userId === "string" ? body.userId : null);

    if (!/^[0-9+()\s-]{8,20}$/.test(phone) || message.length < 1 || message.length > 4000) {
      return new Response(
        JSON.stringify({ error: "phone and message are required and must be valid" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const ZAPI_INSTANCE_ID = Deno.env.get("ZAPI_INSTANCE_ID");
    const ZAPI_TOKEN = Deno.env.get("ZAPI_TOKEN");

    if (!ZAPI_INSTANCE_ID || !ZAPI_TOKEN) {
      console.error("Z-API credentials not configured");
      return new Response(
        JSON.stringify({ error: "WhatsApp service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const formattedPhone = formatPhone(phone);

    // Welcome/verification message must go out only once per number:
    // skip if one was already sent (or is being sent) in the last 24h.
    if ((type || "verification") === "verification") {
      const dedupeAdmin = createClient(
        Deno.env.get("SUPABASE_URL") || "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
      );
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { data: recent } = await dedupeAdmin
        .from("whatsapp_messages")
        .select("id")
        .eq("phone", formattedPhone)
        .eq("type", "verification")
        .in("status", ["sent", "sending"])
        .gte("created_at", since)
        .limit(1);
      if (recent && recent.length > 0) {
        return new Response(
          JSON.stringify({ success: true, status: "skipped_duplicate" }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      // Claim the slot before sending so concurrent calls don't double-send.
      await dedupeAdmin.from("whatsapp_messages").insert({
        user_id: userId || null,
        wallet_address: walletAddress || null,
        phone: formattedPhone,
        message,
        type: "verification",
        status: "sending",
      });
    }
    
    // Send via Z-API
    const zapiUrl = `https://api.z-api.io/instances/${ZAPI_INSTANCE_ID}/token/${ZAPI_TOKEN}/send-text`;
    
    const ZAPI_CLIENT_TOKEN = Deno.env.get("ZAPI_CLIENT_TOKEN") || "";

    const zapiResponse = await fetch(zapiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(ZAPI_CLIENT_TOKEN ? { "Client-Token": ZAPI_CLIENT_TOKEN } : {}),
      },
      body: JSON.stringify({
        phone: formattedPhone,
        message: message,
      }),
    });

    const zapiResult = await zapiResponse.json();
    const status = zapiResponse.ok ? "sent" : "failed";

    console.log(`WhatsApp message ${status} to ${formattedPhone}:`, zapiResult);

    // Save message to database
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    if ((type || "verification") === "verification") {
      await supabaseAdmin.from("whatsapp_messages").update({ status })
        .eq("phone", formattedPhone).eq("type", "verification").eq("status", "sending");
    } else await supabaseAdmin.from("whatsapp_messages").insert({
      user_id: userId || null,
      wallet_address: walletAddress || null,
      phone: formattedPhone,
      message: message,
      type: type || "verification",
      status,
    });

    return new Response(
      JSON.stringify({ success: zapiResponse.ok, status, zapiResult }),
      { status: zapiResponse.ok ? 200 : 502, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("send-whatsapp error:", e);
    // Release any verification slot stuck in "sending" so the user can retry.
    try {
      const body = await req.clone().json().catch(() => null);
      const phone = typeof body?.phone === "string" ? body.phone.replace(/[^0-9]/g, "") : "";
      if (phone) {
        const admin = createClient(
          Deno.env.get("SUPABASE_URL") || "",
          Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
        );
        await admin.from("whatsapp_messages").update({ status: "failed" })
          .eq("phone", phone).eq("type", "verification").eq("status", "sending");
      }
    } catch (cleanupErr) {
      console.error("send-whatsapp cleanup error:", cleanupErr);
    }
    return new Response(
      JSON.stringify({ error: (e as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
