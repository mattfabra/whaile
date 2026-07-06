// Proxy seguro do RPC Helius — esconde a API key do bundle do cliente.
// Encaminha POST JSON-RPC para o Helius mainnet usando HELIUS_API_KEY (secret).
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, solana-client",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const HELIUS_API_KEY = Deno.env.get("HELIUS_API_KEY");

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
  "getVoteAccounts", "isBlockhashValid", "minimumLedgerSlot", "requestAirdrop",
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

  try {
    const body = await req.json();
    const calls = Array.isArray(body) ? body : [body];

    for (const call of calls) {
      const method = call?.method;
      if (typeof method !== "string" || !ALLOWED_METHODS.has(method)) {
        return new Response(
          JSON.stringify({ error: `Method not allowed: ${method}` }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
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
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
