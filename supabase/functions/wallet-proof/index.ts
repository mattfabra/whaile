/**
 * wallet-proof — prova de posse de carteira Solana por assinatura de mensagem.
 *
 * Fluxo (usuário já tem sessão Supabase):
 *   1) { action: "nonce",  wallet }                  -> { nonce, message }
 *   2) o app pede à carteira para assinar `message` (nada é enviado à rede)
 *   3) { action: "verify", wallet, nonce, signature } -> { ok: true }
 *
 * Ao verificar, grava a prova em wallet_ownership_proofs (válida por 10 min).
 * As funções link_active_wallet / claim_identity usam essa prova quando o modo
 * estrito (security_flags.require_wallet_proof) está ligado.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import nacl from "https://esm.sh/tweetnacl@1.0.3";
import bs58 from "https://esm.sh/bs58@5.0.0";
import { allowRate, clientKey, safeError } from "../_shared/guard.ts";

// A autorização é por token Bearer (sem cookies), então CORS aberto não expõe
// credenciais e mantém o app nativo (Capacitor) funcionando.
const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SOLANA_ADDR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const NONCE_TTL_MS = 5 * 60_000;

function json(body: unknown, status: number, cors: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function buildMessage(wallet: string, nonce: string, userId: string): string {
  return [
    "Whaile: confirmar que esta carteira é sua",
    "",
    `Carteira: ${wallet}`,
    `Conta: ${userId}`,
    `Código: ${nonce}`,
    "",
    "Assinar não custa nada e não autoriza nenhuma transação.",
  ].join("\n");
}

function decodeSignature(value: string): Uint8Array | null {
  try {
    const bytes = bs58.decode(value);
    return bytes.length === 64 ? bytes : null;
  } catch {
    return null;
  }
}

serve(async (req: Request) => {
  const cors = CORS;
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !serviceKey) return json({ error: "Misconfigured" }, 500, cors);

    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
    if (!token) return json({ error: "Unauthorized" }, 401, cors);

    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user) return json({ error: "Unauthorized" }, 401, cors);

    if (!allowRate(`wallet-proof:${user.id}:${clientKey(req)}`, 20, 60_000)) {
      return json({ error: "Muitas tentativas. Aguarde um instante." }, 429, cors);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");
    const wallet = String(body?.wallet ?? "");
    if (!SOLANA_ADDR.test(wallet)) return json({ error: "Invalid wallet address" }, 400, cors);

    if (action === "nonce") {
      const nonceBytes = crypto.getRandomValues(new Uint8Array(24));
      const nonce = Array.from(nonceBytes, (b) => b.toString(16).padStart(2, "0")).join("");
      const { error } = await admin.from("wallet_ownership_proofs").insert({
        user_id: user.id,
        wallet_address: wallet,
        nonce,
        expires_at: new Date(Date.now() + NONCE_TTL_MS).toISOString(),
      });
      if (error) throw error;
      return json({ nonce, message: buildMessage(wallet, nonce, user.id) }, 200, cors);
    }

    if (action === "verify") {
      const nonce = String(body?.nonce ?? "");
      const signature = decodeSignature(String(body?.signature ?? ""));
      if (!/^[a-f0-9]{48}$/.test(nonce) || !signature) {
        return json({ error: "Invalid proof" }, 400, cors);
      }

      const { data: row, error: lookupError } = await admin
        .from("wallet_ownership_proofs")
        .select("id, user_id, wallet_address, expires_at, verified_at")
        .eq("nonce", nonce)
        .maybeSingle();
      if (lookupError) throw lookupError;

      if (
        !row ||
        row.user_id !== user.id ||
        row.wallet_address !== wallet ||
        row.verified_at ||
        new Date(row.expires_at).getTime() < Date.now()
      ) {
        return json({ error: "Invalid or expired challenge" }, 400, cors);
      }

      const message = new TextEncoder().encode(buildMessage(wallet, nonce, user.id));
      const publicKey = bs58.decode(wallet);
      const valid = publicKey.length === 32 && nacl.sign.detached.verify(message, signature, publicKey);
      if (!valid) return json({ error: "Invalid signature" }, 400, cors);

      // Marca como usado só se ainda não foi (evita reutilizar o mesmo desafio).
      const { data: marked, error: markError } = await admin
        .from("wallet_ownership_proofs")
        .update({ verified_at: new Date().toISOString() })
        .eq("id", row.id)
        .is("verified_at", null)
        .select("id");
      if (markError) throw markError;
      if (!marked?.length) return json({ error: "Invalid or expired challenge" }, 400, cors);

      return json({ ok: true }, 200, cors);
    }

    return json({ error: "Unknown action" }, 400, cors);
  } catch (e) {
    return safeError(e, cors, "wallet-proof");
  }
});
