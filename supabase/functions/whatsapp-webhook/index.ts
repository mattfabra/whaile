import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { getWhatsAppProvider, normalizePhone } from "../_shared/whatsapp/provider.ts";
import { handleInbound, isDuplicate, type InboundProfile } from "../_shared/alfred/handleInbound.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const APP_URL = Deno.env.get("SITE_URL") || "https://whaile.com.br";
const provider = getWhatsAppProvider();

let warnedMissingSecret = false;

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  let diff = ab.length ^ bb.length;
  const len = Math.max(ab.length, bb.length);
  for (let i = 0; i < len; i++) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

function ok(body: Record<string, unknown>) {
  return new Response(JSON.stringify({ ok: true, ...body }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// deno-lint-ignore no-explicit-any
function background(task: Promise<any>) {
  // deno-lint-ignore no-explicit-any
  const runtime = (globalThis as any).EdgeRuntime;
  if (runtime?.waitUntil) runtime.waitUntil(task);
  else task.catch((e) => console.error("[whatsapp-webhook] background erro:", e));
}

// deno-lint-ignore no-explicit-any
async function findProfile(admin: any, phone: string): Promise<InboundProfile | null> {
  const candidates = new Set<string>([phone]);
  if (phone.startsWith("55")) candidates.add(phone.slice(2));
  else candidates.add(`55${phone}`);

  const { data } = await admin
    .from("profiles")
    .select("user_id, display_name, username, wallet_address, whatsapp_number, updated_at, whatsapp_messages_consent_at, whatsapp_messages_opted_out_at")
    .in("whatsapp_number", [...candidates]);

  const rows = (data || []) as InboundProfile[];
  if (!rows.length) return null;

  // Prioriza o perfil que já tem carteira vinculada (mais recente primeiro)
  const withWallet = rows
    .filter((r) => !!r.wallet_address)
    // deno-lint-ignore no-explicit-any
    .sort((a: any, b: any) => String(b.updated_at || "").localeCompare(String(a.updated_at || "")));

  return (withWallet[0] || rows[0]) as InboundProfile;
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Verificação do webhook da Meta Cloud API (handshake GET)
  if (req.method === "GET") {
    const url = new URL(req.url);
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    const expected = Deno.env.get("META_WHATSAPP_VERIFY_TOKEN");
    if (mode === "subscribe" && expected && token === expected) {
      return new Response(challenge || "", { status: 200 });
    }
    return new Response("forbidden", { status: 403 });
  }

  // Autenticação das mensagens recebidas. Quando WHATSAPP_WEBHOOK_SECRET está
  // definido, só aceita chamadas cujo URL traz ?token=<segredo> (configurado
  // na Z-API pela função whatsapp-diagnose, ação "fix"). Sem o segredo
  // definido, mantém o comportamento anterior para não derrubar o canal.
  const webhookSecret = Deno.env.get("WHATSAPP_WEBHOOK_SECRET") || "";
  if (webhookSecret) {
    const provided = new URL(req.url).searchParams.get("token") || "";
    if (!timingSafeEqual(provided, webhookSecret)) {
      console.warn("[whatsapp-webhook] chamada recusada: token ausente ou inválido");
      return new Response("forbidden", { status: 403 });
    }
  } else if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn("[whatsapp-webhook] WHATSAPP_WEBHOOK_SECRET não definido: mensagens recebidas não são autenticadas");
  }

  try {
    const body = await req.json();
    const inbound = provider.parseInbound(body);

    if (!inbound || inbound.fromMe) {
      return ok({ ignored: true });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const admin = createClient(supabaseUrl, serviceRoleKey);

    if (await isDuplicate(admin, inbound.providerMessageId)) {
      console.log("[whatsapp-webhook] mensagem duplicada ignorada:", inbound.providerMessageId);
      return ok({ duplicate: true });
    }

    const profile = await findProfile(admin, inbound.phone);

    if (!profile) {
      background(handleOnboarding(admin, inbound.phone, inbound.text || ""));
      return ok({ onboarding: true });
    }

    // Responde o provedor rápido; o Whaile processa em segundo plano.
    background(
      handleInbound({ admin, provider, inbound, profile, channel: "whatsapp" }).catch((e) =>
        console.error("[whatsapp-webhook] handleInbound erro:", e)
      )
    );

    return ok({ queued: true });
  } catch (e) {
    console.error("whatsapp-webhook error:", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// ---------------- Onboarding (lead ainda sem conta) ----------------

function newToken(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
}

function looksLikeName(text: string): boolean {
  const t = text.trim();
  return t.length >= 2 && t.length <= 40 && /^[\p{L}\s'.-]+$/u.test(t);
}

// deno-lint-ignore no-explicit-any
async function handleOnboarding(admin: any, rawPhone: string, messageText: string) {
  const phone = normalizePhone(rawPhone);

  const { data: existing } = await admin
    .from("whatsapp_onboarding_sessions")
    .select("id, token, display_name, step, status, expires_at")
    .eq("phone", phone)
    .neq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!existing || new Date(existing.expires_at).getTime() < Date.now()) {
    const token = newToken();
    await admin.from("whatsapp_onboarding_sessions").insert({
      phone,
      token,
      step: "awaiting_name",
      status: "pending",
    });
    await provider.sendText(
      phone,
      "Olá! Sou o Whaile, seu co-piloto financeiro.\n\n" +
        "Posso abrir sua conta agora mesmo por aqui. Em menos de 2 minutos você já pode investir em dólar rendendo, ouro digital, ações tokenizadas e mais, tudo em reais.\n\n" +
        "Para começar: como você se chama?"
    );
    return;
  }

  if (existing.step === "awaiting_name") {
    if (!looksLikeName(messageText)) {
      await provider.sendText(phone, "Me diga só o seu primeiro nome, por favor. Exemplo: Matheus");
      return;
    }
    const displayName = messageText.trim().split(/\s+/)[0];
    await admin
      .from("whatsapp_onboarding_sessions")
      .update({ display_name: displayName, step: "awaiting_signup", updated_at: new Date().toISOString() })
      .eq("id", existing.id);

    await provider.sendText(
      phone,
      `Prazer, ${displayName}.\n\n` +
        "Agora falta só criar sua carteira segura (leva 1 minuto e é protegida por criptografia — só você tem acesso).\n\n" +
        `Toque no link para finalizar:\n${APP_URL}/?wa=${existing.token}\n\n` +
        "Assim que terminar, eu te aviso por aqui e já podemos começar."
    );
    return;
  }

  await provider.sendText(
    phone,
    `${existing.display_name ? existing.display_name + ", f" : "F"}alta só finalizar a criação da sua carteira:\n${APP_URL}/?wa=${existing.token}\n\n` +
      "Depois disso eu cuido do resto por aqui."
  );
}
