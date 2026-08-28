import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { requireCaller, allowRate } from "../_shared/guard.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DEDUPE_HOURS = 24;

function buildMessage(pair: string) {
  return [
    `*Sua posição de liquidez ${pair} saiu da faixa*`,
    "",
    "Fique tranquilo: você não perdeu dinheiro. O valor continua na pool, seguro, e pode ser resgatado quando quiser.",
    "",
    "Na liquidez você ganha uma parte das taxas de troca enquanto o preço fica dentro de uma faixa. O preço saiu dessa faixa, então a posição está parada — sem render por enquanto.",
    "",
    "O que dá para fazer:",
    "• Esperar: se o preço voltar à faixa, ela volta a render sozinha.",
    "• Resgatar e depositar de novo, recentralizando a faixa no preço de hoje.",
    "",
    "Se quiser, me diga o que prefere que eu te ajudo.",
  ].join("\n");
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const caller = await requireCaller(req);
    if (!caller) {
      return new Response(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const pair = String(body?.pair || "").slice(0, 40);
    const walletAddress = String(body?.walletAddress || "").slice(0, 64);
    if (!pair) {
      return new Response(JSON.stringify({ error: "pair obrigatório" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = caller.kind === "user" ? caller.userId : String(body?.userId || "");
    if (!userId) {
      return new Response(JSON.stringify({ error: "userId obrigatório" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!allowRate(`liq-range:${userId}`, 10, 60_000)) {
      return new Response(JSON.stringify({ skipped: "rate-limited" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { data: profile } = await admin
      .from("profiles")
      .select("whatsapp_number")
      .eq("user_id", userId)
      .maybeSingle();

    const phone = profile?.whatsapp_number;
    if (!phone) {
      return new Response(JSON.stringify({ skipped: "sem-whatsapp" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Dedupe: no máximo um aviso por par a cada 24h.
    const since = new Date(Date.now() - DEDUPE_HOURS * 3600_000).toISOString();
    const { data: recent } = await admin
      .from("whatsapp_messages")
      .select("id, message")
      .eq("user_id", userId)
      .eq("type", "liquidity_range")
      .gte("created_at", since)
      .limit(20);

    if ((recent || []).some((m: { message: string }) => (m.message || "").includes(pair))) {
      return new Response(JSON.stringify({ skipped: "ja-avisado" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const message = buildMessage(pair);
    await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/send-whatsapp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("SUPABASE_ANON_KEY") ?? ""}`,
        "x-internal-secret": Deno.env.get("INTERNAL_SECRET") ?? "",
      },
      body: JSON.stringify({ phone, message, type: "liquidity_range", userId, walletAddress }),
    });

    return new Response(JSON.stringify({ sent: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[liquidity-range-alert]", e);
    return new Response(JSON.stringify({ error: "erro interno" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
