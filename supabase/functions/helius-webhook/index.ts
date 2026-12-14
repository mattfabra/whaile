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
import { extractWalletEvents, fmtAmount, isNotableOutflow, type WalletEvent } from "../_shared/alfred/walletEvents.ts";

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
    // Padrão: TRANSFER e SWAP. Para registrar mais tipos (ex.: ANY), defina
    // HELIUS_WEBHOOK_TYPES="ANY" ou uma lista separada por vírgula. Mais tipos
    // significam mais eventos e mais consumo do plano da Helius.
    transactionTypes: (Deno.env.get("HELIUS_WEBHOOK_TYPES") || "TRANSFER,SWAP")
      .split(",").map((t) => t.trim().toUpperCase()).filter((t) => /^[A-Z0-9_]{1,40}$/.test(t)),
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
      if (t?.fromUserAccount) involved.add(String(t.fromUserAccount));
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

  // Histórico de movimentos (entradas e saídas) para o Alfred. Falha aqui nunca
  // impede o aviso de depósito abaixo.
  try {
    await recordWalletEvents(db, txs, walletUser);
  } catch (e) {
    console.error("[helius-webhook] wallet_events erro", e);
  }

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

async function recordWalletEvents(
  db: ReturnType<typeof admin>,
  txs: unknown[],
  walletUser: Map<string, string>,
) {
  const wallets = new Set(walletUser.keys());
  const events: WalletEvent[] = txs.flatMap((tx) => extractWalletEvents(tx, wallets, (m) => MINT_SYMBOLS[m]));
  if (events.length === 0) return;

  const rows = events.map((e) => ({
    user_id: walletUser.get(e.wallet)!,
    wallet_address: e.wallet,
    signature: e.signature,
    kind: e.kind,
    tx_type: e.txType,
    mint: e.mint,
    symbol: e.symbol,
    amount: e.amount,
    counterparty: e.counterparty,
    summary: e.summary,
    occurred_at: e.occurredAt,
  }));
  const { data, error } = await db
    .from("wallet_events")
    .upsert(rows, { onConflict: "signature,wallet_address,kind,mint", ignoreDuplicates: true })
    .select("signature, wallet_address, kind, mint");
  if (error) throw error;

  // Só avisa de movimentos realmente novos (o upsert devolve apenas as linhas inseridas).
  const fresh = new Set((data ?? []).map((r: any) => `${r.signature}|${r.wallet_address}|${r.kind}|${r.mint}`));
  const newEvents = events.filter((e) => fresh.has(`${e.signature}|${e.wallet}|${e.kind}|${e.mint}`));
  await alertNotableOutflows(db, newEvents, walletUser);
}

// Alerta de saída relevante. Desligado por padrão: ative com WALLET_OUTFLOW_ALERTS=on.
// Exige consentimento de mensagens no WhatsApp e respeita o opt-out.
async function alertNotableOutflows(
  db: ReturnType<typeof admin>,
  events: WalletEvent[],
  walletUser: Map<string, string>,
) {
  if ((Deno.env.get("WALLET_OUTFLOW_ALERTS") ?? "").toLowerCase() !== "on") return;
  const own = new Set(walletUser.keys());
  const outflows = events.filter((e) => isNotableOutflow(e) && !(e.counterparty && own.has(e.counterparty)));
  if (outflows.length === 0) return;

  const userIds = [...new Set(outflows.map((e) => walletUser.get(e.wallet)!))];
  const { data: profiles } = await db
    .from("profiles")
    .select("user_id, whatsapp_number, whatsapp_messages_consent_at, whatsapp_messages_opted_out_at")
    .in("user_id", userIds)
    .not("whatsapp_number", "is", null)
    .not("whatsapp_messages_consent_at", "is", null)
    .is("whatsapp_messages_opted_out_at", null);
  const phoneOf = new Map((profiles ?? []).map((p: any) => [p.user_id, String(p.whatsapp_number)]));

  const provider = getWhatsAppProvider();
  for (const e of outflows) {
    const userId = walletUser.get(e.wallet)!;
    const phone = phoneOf.get(userId);
    if (!phone) continue;
    const label = e.mint === "So11111111111111111111111111111111111111112" ? "SOL" : e.symbol;
    const dedupeType = `outflow:${e.signature.slice(0, 24)}:${label.slice(0, 8)}`;
    const { data: seen } = await db
      .from("whatsapp_messages").select("id").eq("wallet_address", e.wallet).eq("type", dedupeType).limit(1);
    if (seen && seen.length) continue;

    const message =
      `Saiu ${fmtAmount(e.amount)} ${label} da sua carteira Whaile. ` +
      `Se foi você, é só ignorar. Se você não reconhece essa saída, não assine nada novo e fale comigo por aqui.`;
    await db.from("whatsapp_messages").insert({
      user_id: userId, wallet_address: e.wallet, phone, message, type: dedupeType, status: "sending",
    });
    const ok = await provider.sendText(phone, message);
    await db.from("whatsapp_messages").update({ status: ok ? "sent" : "failed" })
      .eq("wallet_address", e.wallet).eq("type", dedupeType);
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
