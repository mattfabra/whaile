import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3.23.8";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getWhatsAppProvider } from "../_shared/whatsapp/provider.ts";
import { buildOperationReceipt } from "../_shared/alfred/operationReceipt.ts";

const BodySchema = z.object({
  id: z.string().uuid(),
  token: z.string().min(32).max(256),
  action: z.enum(["get", "complete", "cancel"]),
  walletAddress: z.string().min(32).max(64).optional(),
  txSignature: z.string().min(32).max(128).optional(),
});

async function sha256Hex(value: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string | null, b: string): boolean {
  if (!a || a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return diff === 0;
}

/** Confirma na Helius que a assinatura existe, não falhou e está confirmed/finalized. */
async function verifyTxOnChain(signature: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = Deno.env.get("HELIUS_API_KEY");
  if (!key) return { ok: false, error: "rpc_unavailable" };
  try {
    const res = await fetch(`https://mainnet.helius-rpc.com/?api-key=${key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "pending-op-verify",
        method: "getSignatureStatuses",
        params: [[signature], { searchTransactionHistory: true }],
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return { ok: false, error: "rpc_http" };
    const json = await res.json();
    const status = json?.result?.value?.[0];
    if (!status) return { ok: false, error: "signature_not_found" };
    if (status.err) return { ok: false, error: "signature_failed" };
    const confirmation = String(status.confirmationStatus || "");
    if (confirmation !== "confirmed" && confirmation !== "finalized") {
      return { ok: false, error: "signature_unconfirmed" };
    }
    return { ok: true };
  } catch (error) {
    console.error("[pending-operation] verifyTxOnChain", error);
    return { ok: false, error: "rpc_error" };
  }
}

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Método inválido" }), { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } });

  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) return new Response(JSON.stringify({ error: "Link inválido" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const admin = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
      { auth: { persistSession: false } },
    );
    const { id, token, action, walletAddress, txSignature } = parsed.data;
    const tokenHash = await sha256Hex(token);
    const { data: op, error: lookupError } = await admin.from("pending_operations")
      .select("id, user_id, whatsapp_number, wallet_address, operation_type, operation_data, status, expires_at, created_at, confirmation_token_hash")
      .eq("id", id).maybeSingle();

    if (lookupError) {
      console.error("[pending-operation] lookup", id, lookupError);
      return new Response(JSON.stringify({ error: "lookup_failed" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (!op || !safeEqual(op.confirmation_token_hash, tokenHash)) {
      console.warn("[pending-operation] link inválido", { id, rowFound: Boolean(op), status: op?.status || null, hasToken: Boolean(op?.confirmation_token_hash) });
      return new Response(JSON.stringify({ error: "not_found" }), { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (op.status !== "pending") return new Response(JSON.stringify({ error: "already_consumed", status: op.status }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    if (new Date(op.expires_at).getTime() <= Date.now()) {
      await admin.from("pending_operations").update({ status: "expired" }).eq("id", id).eq("status", "pending");
      return new Response(JSON.stringify({ error: "expired" }), { status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    if (action === "get") {
      // Só o necessário para a tela de confirmação — sem telefone, hash ou PII extra.
      const publicOp = {
        id: op.id,
        operation_type: op.operation_type,
        operation_data: op.operation_data,
        status: op.status,
        expires_at: op.expires_at,
        wallet_address: op.wallet_address,
        created_at: op.created_at,
      };
      return new Response(JSON.stringify({ operation: publicOp }), { headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }
    if (!walletAddress || walletAddress !== op.wallet_address) {
      return new Response(JSON.stringify({ error: "wallet_mismatch" }), { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // complete só fecha a operação depois de conferir a assinatura on-chain.
    // Sem isso o recibo do WhatsApp saía só com o texto proposto pela IA.
    if (action === "complete") {
      if (!txSignature) {
        return new Response(JSON.stringify({ error: "tx_signature_required" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const verified = await verifyTxOnChain(txSignature);
      if (!verified.ok) {
        return new Response(JSON.stringify({ error: "tx_not_confirmed", reason: verified.error }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }

    const nextStatus = action === "cancel" ? "cancelled" : "confirmed";
    const completedAt = new Date();
    const operationData = action === "complete"
      ? { ...op.operation_data, execution: { txSignature, completedAt: completedAt.toISOString(), verifiedOnChain: true } }
      : op.operation_data;
    const { data: updated } = await admin.from("pending_operations")
      .update({ status: nextStatus, operation_data: operationData, confirmation_token_hash: null, updated_at: completedAt.toISOString() })
      .eq("id", id).eq("status", "pending").select("id").maybeSingle();
    if (!updated) return new Response(JSON.stringify({ error: "already_consumed" }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    // A foto financeira publicada pelo site ficou velha no instante em que a
    // operação foi concluída. Apagando a linha, o próximo pedido no WhatsApp
    // recalcula tudo on-chain e já enxerga a posição recém-criada/resgatada.
    if (op.wallet_address) {
      const { error: snapErr } = await admin.from("alfred_snapshots").delete().eq("wallet_address", op.wallet_address);
      if (snapErr) console.warn("[pending-operation] falha ao invalidar snapshot:", snapErr.message);
    }

    // Cancelamento: registra no histórico para o Whaile saber que a proposta
    // foi descartada e não deduzir saldos a partir dela.
    if (action === "cancel") {
      try {
        const label = String(op.operation_type || "operação").replace(/_/g, " ");
        const note = `A operação de ${label} foi cancelada pelo usuário. Os fundos não foram movimentados e nenhuma transação foi enviada para a rede.`;
        const channel = op.whatsapp_number ? "whatsapp" : "web";
        const { data: session } = await admin.from("conversation_sessions")
          .select("id").eq("user_id", op.user_id).eq("channel", channel)
          .order("updated_at", { ascending: false }).limit(1).maybeSingle();
        if (session?.id) {
          await admin.from("conversation_messages").insert({
            session_id: session.id, role: "assistant", content: note,
            metadata: { channel, type: "operation_cancelled", pending_operation_id: op.id },
          });
          await admin.from("conversation_sessions").update({ updated_at: new Date().toISOString() }).eq("id", session.id);
        }
        if (op.whatsapp_number) {
          await admin.from("whatsapp_messages").insert({
            user_id: op.user_id, wallet_address: op.wallet_address, phone: op.whatsapp_number,
            message: note, type: "operation_cancelled", status: "logged",
          });
        }
      } catch (e) {
        console.warn("[pending-operation] falha ao registrar cancelamento:", e);
      }
    }



    if (action === "complete" && op.whatsapp_number) {
      const sendReceipt = async () => {
        const details = op.operation_data?.details && typeof op.operation_data.details === "object"
          ? op.operation_data.details as Record<string, unknown>
          : {};
        const receipt = buildOperationReceipt(op.operation_type, details, txSignature, completedAt);
        const sent = await getWhatsAppProvider().sendText(op.whatsapp_number, receipt);
        await admin.from("whatsapp_messages").insert({
          user_id: op.user_id, wallet_address: op.wallet_address, phone: op.whatsapp_number,
          message: receipt, type: "operation_receipt", status: sent ? "sent" : "failed",
        });
        // O recibo é o único conteúdo do WhatsApp que também aparece no chat do
        // site: gravamos na sessão web (criando se ainda não existir) além da
        // sessão do WhatsApp.
        const channels = ["whatsapp", "web"] as const;
        for (const channel of channels) {
          let { data: session } = await admin.from("conversation_sessions")
            .select("id").eq("user_id", op.user_id).eq("channel", channel)
            .order("updated_at", { ascending: false }).limit(1).maybeSingle();
          if (!session?.id && channel === "web") {
            const { data: created } = await admin.from("conversation_sessions")
              .insert({ user_id: op.user_id, channel: "web", wallet_address: op.wallet_address })
              .select("id").maybeSingle();
            session = created;
          }
          if (!session?.id) continue;
          await admin.from("conversation_messages").insert({
            session_id: session.id, role: "assistant", content: receipt,
            metadata: { channel, type: "operation_receipt", pending_operation_id: op.id },
          });
          await admin.from("conversation_sessions").update({ updated_at: new Date().toISOString() }).eq("id", session.id);
        }
      };
      // O check da página não deve esperar a latência do provedor de WhatsApp.
      // deno-lint-ignore no-explicit-any
      const runtime = (globalThis as any).EdgeRuntime;
      if (runtime?.waitUntil) runtime.waitUntil(sendReceipt());
      else sendReceipt().catch((error) => console.error("[pending-operation] receipt", error));
    }
    return new Response(JSON.stringify({ success: true, status: nextStatus }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    console.error("[pending-operation]", error);
    return new Response(JSON.stringify({ error: "Falha ao validar a operação" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});