// Bridge.xyz (sandbox) — Pix on-ramp (BRL -> USDC Solana) e off-ramp (USDC -> BRL Pix).
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { resolveCaller } from "../_shared/guard.ts";

const API_KEY = Deno.env.get("BRIDGE_API_KEY") ?? "";
const ENV = (Deno.env.get("BRIDGE_ENVIRONMENT") ?? "sandbox").trim().toLowerCase();
const BASE = ENV === "production" ? "https://api.bridge.xyz" : "https://api.sandbox.bridge.xyz";
const SOLANA_ADDR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

async function bridge(path: string, method = "GET", body?: unknown) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Api-Key": API_KEY,
      "Content-Type": "application/json",
      ...(method === "POST" ? { "Idempotency-Key": crypto.randomUUID() } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("[bridge-pix]", method, path, res.status, JSON.stringify(data).slice(0, 500));
    throw new Error(data?.message || `Bridge respondeu ${res.status}`);
  }
  return data;
}

// Instruções de depósito variam por trilho; extrai o que existir para o Pix.
function pixInstructions(t: any) {
  const i = t?.source_deposit_instructions ?? {};
  return {
    brCode: i.br_code ?? i.brcode ?? i.pix_copy_paste ?? i.qr_code ?? i.emv ?? null,
    pixKey: i.pix_key ?? i.deposit_message ?? null,
    amount: i.amount ?? t?.amount ?? null,
    currency: i.currency ?? "brl",
    raw: i,
  };
}

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("status") }),
  z.object({ action: z.literal("kyc_start"), fullName: z.string().min(3).max(120), email: z.string().email() }),
  z.object({ action: z.literal("onramp"), amountBrl: z.number().min(10).max(50000), walletAddress: z.string().regex(SOLANA_ADDR) }),
  z.object({
    action: z.literal("offramp"),
    amountUsdc: z.number().min(1).max(10000),
    walletAddress: z.string().regex(SOLANA_ADDR),
    pixKey: z.string().min(3).max(140),
    ownerName: z.string().min(3).max(120),
  }),
  z.object({ action: z.literal("transfer_status"), transferId: z.string().min(3).max(100) }),
]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    if (!API_KEY) return json({ configured: false, error: "Bridge não configurada" }, 200);

    const caller = await resolveCaller(req);
    if (caller.kind !== "user") return json({ error: "Faça login para usar o Pix" }, 401);

    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
    const input = parsed.data;

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: u } = await admin.auth.admin.getUserById(caller.userId);
    const meta = (u?.user?.app_metadata ?? {}) as Record<string, any>;
    let customerId: string | null = meta.bridge_customer_id ?? null;
    const kycLinkId: string | null = meta.bridge_kyc_link_id ?? null;

    // Recupera o customer a partir do link de KYC, se ainda não salvo.
    let kyc: any = null;
    if (kycLinkId) {
      try {
        kyc = await bridge(`/v0/kyc_links/${kycLinkId}`);
        if (!customerId && kyc?.customer_id) {
          customerId = kyc.customer_id;
          await admin.auth.admin.updateUserById(caller.userId, { app_metadata: { ...meta, bridge_customer_id: customerId } });
        }
      } catch { /* segue com o que tiver */ }
    }

    if (input.action === "status") {
      return json({
        configured: true,
        environment: ENV,
        hasCustomer: !!customerId,
        kycStatus: kyc?.kyc_status ?? null,
        tosStatus: kyc?.tos_status ?? null,
        kycLink: kyc?.kyc_link ?? null,
        tosLink: kyc?.tos_link ?? null,
      });
    }

    if (input.action === "kyc_start") {
      const link = await bridge("/v0/kyc_links", "POST", { full_name: input.fullName, email: input.email, type: "individual" });
      await admin.auth.admin.updateUserById(caller.userId, {
        app_metadata: { ...meta, bridge_kyc_link_id: link.id, bridge_customer_id: link.customer_id ?? customerId },
      });
      return json({ kycLink: link.kyc_link, tosLink: link.tos_link, kycStatus: link.kyc_status });
    }

    if (!customerId) return json({ error: "Conclua a verificação de identidade antes do Pix", needsKyc: true }, 400);

    if (input.action === "onramp") {
      const t = await bridge("/v0/transfers", "POST", {
        on_behalf_of: customerId,
        amount: input.amountBrl.toFixed(2),
        source: { payment_rail: "pix", currency: "brl" },
        destination: { payment_rail: "solana", currency: "usdc", to_address: input.walletAddress },
      });
      return json({ transferId: t.id, state: t.state, pix: pixInstructions(t) });
    }

    if (input.action === "offramp") {
      const ext = await bridge(`/v0/customers/${customerId}/external_accounts`, "POST", {
        currency: "brl",
        account_type: "pix",
        account_owner_name: input.ownerName,
        pix_key: input.pixKey,
      });
      const t = await bridge("/v0/transfers", "POST", {
        on_behalf_of: customerId,
        amount: input.amountUsdc.toFixed(2),
        source: { payment_rail: "solana", currency: "usdc", from_address: input.walletAddress },
        destination: { payment_rail: "pix", currency: "brl", external_account_id: ext.id },
      });
      const i = t?.source_deposit_instructions ?? {};
      return json({
        transferId: t.id,
        state: t.state,
        deposit: { toAddress: i.to_address ?? null, amount: i.amount ?? input.amountUsdc.toFixed(2), currency: "USDC" },
      });
    }

    if (input.action === "transfer_status") {
      const t = await bridge(`/v0/transfers/${input.transferId}`);
      if (t?.on_behalf_of && t.on_behalf_of !== customerId) return json({ error: "Não encontrado" }, 404);
      return json({ transferId: t.id, state: t.state, receipt: t.receipt ?? null });
    }

    return json({ error: "Ação inválida" }, 400);
  } catch (e) {
    return json({ error: (e as Error).message || "Erro na Bridge" }, 502);
  }
});
