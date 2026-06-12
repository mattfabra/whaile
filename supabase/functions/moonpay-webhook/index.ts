import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

// Webhook endpoint: NOT browser-accessible. Reject CORS preflights from browsers.
const corsHeaders = {
  "Access-Control-Allow-Origin": "null",
  "Access-Control-Allow-Headers": "content-type, moonpay-signature-v2",
};

const enc = new TextEncoder();

async function verifySignature(rawBody: string, signatureHeader: string, secret: string): Promise<boolean> {
  // MoonPay v2 header format: "t=<timestamp>,s=<hex hmac>"
  try {
    const parts = Object.fromEntries(
      signatureHeader.split(",").map((kv) => {
        const [k, v] = kv.trim().split("=");
        return [k, v];
      })
    ) as { t?: string; s?: string };

    if (!parts.t || !parts.s) return false;

    const payload = `${parts.t}.${rawBody}`;
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
    const hex = Array.from(new Uint8Array(sigBuf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    // constant-time compare
    if (hex.length !== parts.s.length) return false;
    let diff = 0;
    for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ parts.s.charCodeAt(i);
    return diff === 0;
  } catch {
    return false;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const rawBody = await req.text();
    const signature = req.headers.get("moonpay-signature-v2") || "";
    const webhookKey = Deno.env.get("MOONPAY_WEBHOOK_KEY") || "";

    if (!webhookKey) {
      console.error("[moonpay-webhook] MOONPAY_WEBHOOK_KEY not configured");
      return new Response(JSON.stringify({ error: "not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const valid = await verifySignature(rawBody, signature, webhookKey);
    if (!valid) {
      console.warn("[moonpay-webhook] invalid signature");
      return new Response(JSON.stringify({ error: "invalid signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const event = JSON.parse(rawBody);
    console.log("[moonpay-webhook] event:", event?.type, event?.data?.id);

    // Persist event for audit/reconciliation
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    await supabase.from("moonpay_webhook_events").insert({
      event_type: event?.type ?? "unknown",
      moonpay_id: event?.data?.id ?? null,
      status: event?.data?.status ?? null,
      payload: event,
    });

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[moonpay-webhook] error:", e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
