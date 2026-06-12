import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { z } from "https://esm.sh/zod@3.23.8";
import { buildCorsHeaders } from "../_shared/cors.ts";

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 20;
const RATE_LIMIT_WINDOW = 60_000;

const checkRateLimit = (key: string): boolean => {
  const now = Date.now();
  const r = rateLimitMap.get(key);
  if (!r || now > r.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }
  if (r.count >= RATE_LIMIT) return false;
  r.count++;
  return true;
};

const num = z.union([z.string(), z.number()]).transform((v) => Number(v));

const AddSchema = z.object({
  operation: z.literal("add"),
  poolId: z.string().uuid(),
  token0Amount: num,
  token1Amount: num,
}).refine((d) => Number.isFinite(d.token0Amount) && d.token0Amount > 0 && d.token0Amount < 1e15)
  .refine((d) => Number.isFinite(d.token1Amount) && d.token1Amount > 0 && d.token1Amount < 1e15);

const RemoveSchema = z.object({
  operation: z.literal("remove"),
  poolId: z.string().uuid(),
  lpTokens: num,
}).refine((d) => Number.isFinite(d.lpTokens) && d.lpTokens > 0 && d.lpTokens < 1e15);

const BodySchema = z.discriminatedUnion("operation", [AddSchema, RemoveSchema]);

serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const json = (status: number, payload: unknown) =>
    new Response(JSON.stringify(payload), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const clientIP = req.headers.get("x-forwarded-for") || "unknown";
    if (!checkRateLimit(clientIP)) return json(429, { error: "Rate limit exceeded" });

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json(401, { error: "Authorization header required" });

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    );
    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );
    if (authError || !user) return json(401, { error: "User not authenticated" });

    const raw = await req.json().catch(() => null);
    const parsed = BodySchema.safeParse(raw);
    if (!parsed.success) return json(400, { error: "Invalid input", details: parsed.error.flatten() });
    const body = parsed.data;

    const { data: pool, error: poolError } = await supabase
      .from("pools").select("*").eq("id", body.poolId).single();
    if (poolError || !pool) return json(404, { error: "Pool not found" });

    const auditBase = {
      user_id: user.id,
      severity: "info" as const,
      source: "dex-liquidity-operations",
      ip_address: clientIP,
      user_agent: req.headers.get("user-agent") ?? null,
    };

    if (body.operation === "add") {
      const { token0Amount, token1Amount, poolId } = body;
      const lpTokensCalculated = Math.sqrt(token0Amount * token1Amount);

      const { error: positionError } = await supabase.from("positions").insert({
        user_id: user.id,
        pool_id: poolId,
        position_type: "liquidity",
        asset_symbol: `${pool.token0_symbol}/${pool.token1_symbol}`,
        amount: lpTokensCalculated,
        initial_value: token0Amount + token1Amount,
        current_value: token0Amount + token1Amount,
      });
      if (positionError) throw positionError;

      const newReserve0 = Number(pool.reserve0) + token0Amount;
      const newReserve1 = Number(pool.reserve1) + token1Amount;
      if (newReserve0 <= 0 || newReserve1 <= 0) return json(400, { error: "Invalid liquidity amounts" });

      const { error: updateError } = await supabase.from("pools").update({
        reserve0: newReserve0,
        reserve1: newReserve1,
        total_value_locked: newReserve0 + newReserve1,
        updated_at: new Date().toISOString(),
      }).eq("id", poolId);
      if (updateError) throw updateError;

      await supabase.from("transactions").insert({
        user_id: user.id,
        transaction_type: "add_liquidity",
        from_asset: pool.token0_symbol,
        to_asset: pool.token1_symbol,
        from_amount: token0Amount,
        to_amount: token1Amount,
        status: "confirmed",
        metadata: { pool_id: poolId, lp_tokens: lpTokensCalculated },
      });

      await admin.from("audit_log").insert({
        ...auditBase,
        event_type: "liquidity_added",
        metadata: { pool_id: poolId, token0Amount, token1Amount, lp_tokens: lpTokensCalculated },
      });

      return json(200, { success: true, lpTokens: lpTokensCalculated.toString() });
    }

    // remove
    const { lpTokens, poolId } = body;
    const totalSupply = Number(pool.reserve0) + Number(pool.reserve1);
    if (totalSupply <= 0) return json(400, { error: "Invalid liquidity parameters" });
    const share = lpTokens / totalSupply;
    const token0Out = Number(pool.reserve0) * share;
    const token1Out = Number(pool.reserve1) * share;
    const newReserve0 = Number(pool.reserve0) - token0Out;
    const newReserve1 = Number(pool.reserve1) - token1Out;
    if (newReserve0 < 0 || newReserve1 < 0) return json(400, { error: "Insufficient liquidity to remove" });

    const { error: positionError } = await supabase.from("positions").update({
      is_active: false,
      closed_at: new Date().toISOString(),
    }).eq("user_id", user.id).eq("pool_id", poolId).eq("position_type", "liquidity");
    if (positionError) throw positionError;

    const { error: updateError } = await supabase.from("pools").update({
      reserve0: newReserve0,
      reserve1: newReserve1,
      total_value_locked: newReserve0 + newReserve1,
      updated_at: new Date().toISOString(),
    }).eq("id", poolId);
    if (updateError) throw updateError;

    await supabase.from("transactions").insert({
      user_id: user.id,
      transaction_type: "remove_liquidity",
      from_asset: `${pool.token0_symbol}/${pool.token1_symbol}`,
      to_asset: pool.token0_symbol,
      from_amount: lpTokens,
      to_amount: token0Out,
      status: "confirmed",
      metadata: { pool_id: poolId, token0_received: token0Out, token1_received: token1Out },
    });

    await admin.from("audit_log").insert({
      ...auditBase,
      event_type: "liquidity_removed",
      metadata: { pool_id: poolId, lp_tokens: lpTokens, token0_received: token0Out, token1_received: token1Out },
    });

    return json(200, { success: true, token0Amount: token0Out.toString(), token1Amount: token1Out.toString() });
  } catch (error) {
    console.error("[LIQUIDITY] Error:", error);
    return json(500, { error: error instanceof Error ? error.message : "Unknown error" });
  }
});
