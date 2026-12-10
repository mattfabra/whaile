// Proxy seguro do RPC Helius — esconde a API key do bundle do cliente.
// Encaminha POST JSON-RPC para o Helius mainnet usando HELIUS_API_KEY (secret).
import { rateLimit } from "../_shared/guard.ts";

const MAX_BATCH = 100;
const WRITE_METHODS = new Set(["sendTransaction", "simulateTransaction"]);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, solana-client",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const HELIUS_API_KEY = Deno.env.get("HELIUS_API_KEY");
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

// Métodos permitidos (read-only + sendTransaction). Bloqueia métodos administrativos.
const ALLOWED_METHODS = new Set([
  "getAccountInfo", "getBalance", "getBlock", "getBlockHeight", "getBlockProduction",
  "getBlockCommitment", "getBlocks", "getBlocksWithLimit", "getBlockTime",
  "getClusterNodes", "getEpochInfo", "getEpochSchedule", "getFeeForMessage",
  "getFirstAvailableBlock", "getGenesisHash", "getHealth", "getHighestSnapshotSlot",
  "getIdentity", "getInflationGovernor", "getInflationRate", "getInflationReward",
  "getLargestAccounts", "getLatestBlockhash", "getLeaderSchedule",
  "getMaxRetransmitSlot", "getMaxShredInsertSlot", "getMinimumBalanceForRentExemption",
  "getMultipleAccounts", "getProgramAccounts", "getRecentPerformanceSamples",
  "getRecentPrioritizationFees", "getSignatureStatuses", "getSignaturesForAddress",
  "getSlot", "getSlotLeader", "getSlotLeaders", "getStakeActivation",
  "getStakeMinimumDelegation", "getSupply", "getTokenAccountBalance",
  "getTokenAccountsByDelegate", "getTokenAccountsByOwner", "getTokenLargestAccounts",
  "getTokenSupply", "getTransaction", "getTransactionCount", "getVersion",
  "getVoteAccounts", "isBlockhashValid", "minimumLedgerSlot",
  "sendTransaction", "simulateTransaction",
  // Helius DAS / extras
  "getAsset", "getAssetsByOwner", "getAssetsByGroup", "searchAssets",
  "getTokenAccounts", "getAssetProof",
]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  if (!HELIUS_API_KEY) {
    return new Response(JSON.stringify({ error: "HELIUS_API_KEY not configured" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Exige apikey/Authorization do projeto. Sem isso = 401 (bloqueia scrape aberto).
  const authHeader = req.headers.get("Authorization") ?? "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const apikey = req.headers.get("apikey") ?? "";
  const hasProjectKey =
    Boolean(SUPABASE_ANON_KEY) &&
    (bearer === SUPABASE_ANON_KEY || apikey === SUPABASE_ANON_KEY);
  if (!hasProjectKey) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Limite generoso por IP (o app consulta o RPC com frequência): só barra
  // abuso evidente que consumiria a cota da Helius. Ajuste o valor se preciso.
  const limited = rateLimit(req, corsHeaders, { name: "solana-rpc", limit: 2400 });
  if (limited) return limited;

  try {
    const body = await req.json();
    const calls = Array.isArray(body) ? body : [body];

    if (calls.length === 0 || calls.length > MAX_BATCH) {
      return new Response(
        JSON.stringify({ error: `Batch size must be between 1 and ${MAX_BATCH}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    let hasWrite = false;
    for (const call of calls) {
      const method = call?.method;
      if (typeof method !== "string" || !ALLOWED_METHODS.has(method)) {
        return new Response(
          JSON.stringify({ error: `Method not allowed: ${method}` }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      if (WRITE_METHODS.has(method)) hasWrite = true;
    }

    // Writes (send/simulate) share a tighter per-IP budget after project auth above.
    if (hasWrite) {
      const writeLimited = rateLimit(req, corsHeaders, { name: "solana-rpc-write", limit: 120 });
      if (writeLimited) return writeLimited;
    }

    const upstream = await fetch(
      `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[solana-rpc-proxy] erro:", e);
    return new Response(JSON.stringify({ error: "Erro ao consultar o RPC" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
