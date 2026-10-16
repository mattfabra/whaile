/**
 * helius-webhook
 *
 * POST (Helius)  -> recebe transações Enhanced (TRANSFER/SWAP), detecta
 *                   depósitos em carteiras Whaile e avisa no WhatsApp.
 *                   Auth: header Authorization == HELIUS_WEBHOOK_SECRET.
 * POST ?action=sync -> cria/atualiza o webhook na Helius com todas as
 *                   carteiras cadastradas. Auth: x-internal-secret / x-cron-secret.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { requireMachineCaller } from "../_shared/guard.ts";
import { getWhatsAppProvider } from "../_shared/whatsapp/provider.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, x-cron-secret, x-internal-secret",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });

const WEBHOOK_URL = "https://ugbpfywxmeiiouwjoowz.supabase.co/functions/v1/helius-webhook";
const LAMPORTS = 1_000_000_000;
const MINT_SYMBOLS: Record<string, string> = {
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: "USDC",
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: "USDT",
  So11111111111111111111111111111111111111112: "SOL",
  "3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh": "BTC",
  "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs": "ETH",
  J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn: "jitoSOL",
  bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1: "bSOL",
  JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: "JUP",
  DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263: "BONK",
};

const admin = () =>
  createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

function timingSafeEqual(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function isHeliusAuthorized(req: Request) {
  const provided = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  const secrets = [Deno.env.get("HELIUS_WEBHOOK_SECRET"), Deno.env.get("INTERNAL_SECRET")].filter(Boolean) as string[];
  return secrets.some((s) => timingSafeEqual(provided, s));
}

async function allWallets(db: ReturnType<typeof admin>): Promise<string[]> {
  const set = new Set<string>();
  const [p, w] = await Promise.all([
    db.from("profiles").select("wallet_address").not("wallet_address", "is", null).limit(10000),
    db.from("user_wallets").select("wallet_address").limit(10000),
  ]);
  for (const r of [...(p.data ?? []), ...(w.data ?? [])]) {
    const a = String((r as any).wallet_address || "").trim();
    if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a)) set.add(a);
  }
  return [...set];
}

async function syncWebhook() {
  const key = Deno.env.get("HELIUS_API_KEY");
  const secret = Deno.env.get("HELIUS_WEBHOOK_SECRET");
  if (!key || !secret) return json({ error: "HELIUS_API_KEY/HELIUS_WEBHOOK_SECRET ausente" }, 500);
  const addresses = await allWallets(admin());
  if (addresses.length === 0) return json({ ok: true, synced: 0, note: "nenhuma carteira" });

  const base = "https://api.helius.xyz/v0/webhooks";
  const list = await fetch(`${base}?api-key=${key}`);
  if (!list.ok) return json({ error: "Falha ao listar webhooks", status: list.status }, 502);
  const hooks = (await list.json()) as any[];
  const existing = hooks.find((h) => h.webhookURL === WEBHOOK_URL);

  const payload = {
    webhookURL: WEBHOOK_URL,
    transactionTypes: ["TRANSFER", "SWAP"],
    accountAddresses: addresses,
    webhookType: "enhanced",
    authHeader: secret,
  };
  const res = await fetch(
    existing ? `${base}/${existing.webhookID}?api-key=${key}` : `${base}?api-key=${key}`,
    { method: existing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
  );
  if (!res.ok) {
    console.error("[helius-webhook] sync falhou", res.status, await res.text());
    return json({ error: "Falha ao salvar webhook", status: res.status }, 502);
  }
  const saved = await res.json();
  return json({ ok: true, webhookID: saved.webhookID, mode: existing ? "updated" : "created", synced: addresses.length });
}

const fmt = (n: number) =>
  n.toLocaleString("pt-BR", { maximumFractionDigits: n < 1 ? 6 : 4 });

type Deposit = { wallet: string; amount: number; symbol: string; signature: string };

function extractDeposits(tx: any, wallets: Set<string>): Deposit[] {
  const out: Deposit[] = [];
  const sig = String(tx?.signature || "");
  const type = String(tx?.type || "").toUpperCase();
  if (!sig || (type !== "TRANSFER" && type !== "SWAP")) return out;

  // Em SWAP só vale entrada vinda de terceiro; o próprio swap do usuário não é depósito.
  const feePayer = String(tx?.feePayer || "");
  for (const t of tx?.nativeTransfers ?? []) {
    const to = String(t?.toUserAccount || "");
    if (!wallets.has(to) || t?.fromUserAccount === to || feePayer === to) continue;
    const amount = Number(t?.amount || 0) / LAMPORTS;
    if (amount >= 0.0001) out.push({ wallet: to, amount, symbol: "SOL", signature: sig });
  }
  for (const t of tx?.tokenTransfers ?? []) {
    const to = String(t?.toUserAccount || "");
    if (!wallets.has(to) || t?.fromUserAccount === to || feePayer === to) continue;
    const amount = Number(t?.tokenAmount || 0);
    if (amount <= 0) continue;
    const mint = String(t?.mint || "");
    out.push({ wallet: to, amount, symbol: MINT_SYMBOLS[mint] ?? `tokens (${mint.slice(0, 4)}…)`, signature: sig });
  }
  return out;
}

async function handleTransactions(body: unknown) {
  const txs = Array.isArray(body) ? body : [];
  if (txs.length === 0) return;
  const db = admin();

  // Carteiras envolvidas no lote
  const involved = new Set<string>();
  for (const tx of txs) {
    for (const t of [...(tx?.nativeTransfers ?? []), ...(tx?.tokenTransfers ?? [])]) {
      if (t?.toUserAccount) involved.add(String(t.toUserAccount));
    }
  }
  if (involved.size === 0) return;
  const list = [...involved];

  const [prof, uw] = await Promise.all([
    db.from("profiles").select("user_id, wallet_address").in("wallet_address", list),
    db.from("user_wallets").select("user_id, wallet_address").in("wallet_address", list),
  ]);
  const walletUser = new Map<string, string>();
  for (const r of [...(prof.data ?? []), ...(uw.data ?? [])] as any[]) walletUser.set(r.wallet_address, r.user_id);
  if (walletUser.size === 0) return;

  const deposits = txs.flatMap((tx) => extractDeposits(tx, new Set(walletUser.keys())));
  if (deposits.length === 0) return;

  const userIds = [...new Set(deposits.map((d) => walletUser.get(d.wallet)!))];
  const { data: phones } = await db
    .from("profiles").select("user_id, whatsapp_number").in("user_id", userIds).not("whatsapp_number", "is", null);
  const phoneOf = new Map((phones ?? []).map((p: any) => [p.user_id, String(p.whatsapp_number)]));

  const provider = getWhatsAppProvider();
  for (const d of deposits) {
    const userId = walletUser.get(d.wallet)!;
    const phone = phoneOf.get(userId);
    if (!phone) continue;
    const dedupeType = `deposit:${d.signature.slice(0, 24)}:${d.symbol.slice(0, 8)}`;
    const { data: seen } = await db
      .from("whatsapp_messages").select("id").eq("wallet_address", d.wallet).eq("type", dedupeType).limit(1);
    if (seen && seen.length) continue;

    const message = `Depósito recebido: ${fmt(d.amount)} ${d.symbol} na sua carteira Whaile!`;
    await db.from("whatsapp_messages").insert({
      user_id: userId, wallet_address: d.wallet, phone, message, type: dedupeType, status: "sending",
    });
    const ok = await provider.sendText(phone, message);
    await db.from("whatsapp_messages").update({ status: ok ? "sent" : "failed" })
      .eq("wallet_address", d.wallet).eq("type", dedupeType);
  }
}

let lastPublicSync = 0;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const action = new URL(req.url).searchParams.get("action");
  if (action === "sync") {
    // Máquina (cron/interno) sempre; demais chamadas (gatilho do banco ao
    // cadastrar carteira) no máximo 1x por minuto. O sync só reenvia à Helius
    // a lista de carteiras do próprio banco, então não expõe dados.
    const denied = requireMachineCaller(req, cors);
    if (denied) {
      if (Date.now() - lastPublicSync < 60_000) return json({ ok: true, throttled: true });
      lastPublicSync = Date.now();
    }
    try { return await syncWebhook(); } catch (e) {
      console.error("[helius-webhook] sync erro", e);
      return json({ error: "Erro interno" }, 500);
    }
  }

  if (!isHeliusAuthorized(req)) return json({ error: "Unauthorized" }, 401);
  const body = await req.json().catch(() => null);

  // Responde rápido; o processamento continua em segundo plano.
  const work = handleTransactions(body).catch((e) => console.error("[helius-webhook] erro", e));
  // deno-lint-ignore no-explicit-any
  (globalThis as any).EdgeRuntime?.waitUntil?.(work);
  return json({ ok: true });
});
