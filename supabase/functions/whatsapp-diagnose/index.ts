import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const base = () => {
  const id = Deno.env.get("ZAPI_INSTANCE_ID");
  const token = Deno.env.get("ZAPI_TOKEN");
  if (!id || !token) return null;
  return `https://api.z-api.io/instances/${id}/token/${token}`;
};

const headers = () => {
  const clientToken = Deno.env.get("ZAPI_CLIENT_TOKEN") || "";
  return {
    "Content-Type": "application/json",
    ...(clientToken ? { "Client-Token": clientToken } : {}),
  };
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const b = base();
  if (!b) {
    return new Response(JSON.stringify({ error: "Z-API não configurada" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const body = await req.json().catch(() => ({} as Record<string, unknown>));
  const action = typeof body?.action === "string" ? body.action : "status";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const webhookUrl = `${supabaseUrl}/functions/v1/whatsapp-webhook`;

  const out: Record<string, unknown> = { webhookUrl };

  try {
    if (action === "fix") {
      const res = await fetch(`${b}/update-webhook-received`, {
        method: "PUT",
        headers: headers(),
        body: JSON.stringify({ value: webhookUrl }),
      });
      out.updateReceived = { status: res.status, body: await res.text() };

      const res2 = await fetch(`${b}/update-webhook-message-status`, {
        method: "PUT",
        headers: headers(),
        body: JSON.stringify({ value: "" }),
      });
      out.updateStatus = { status: res2.status, body: await res2.text() };
    }

    for (const path of ["status", "device"]) {
      const res = await fetch(`${b}/${path}`, { headers: headers() });
      out[path] = { status: res.status, body: await res.text() };
    }

    return new Response(JSON.stringify(out, null, 2), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
