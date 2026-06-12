import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { z } from "https://esm.sh/zod@3.23.8";
import { buildCorsHeaders } from "../_shared/cors.ts";

// In-memory rate limit (best-effort within a single edge instance)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 10;
const RATE_LIMIT_WINDOW = 60_000;

const checkRateLimit = (key: string): boolean => {
  const now = Date.now();
  const record = rateLimitMap.get(key);
  if (!record || now > record.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }
  if (record.count >= RATE_LIMIT) return false;
  record.count++;
  return true;
};

const BodySchema = z.object({
  tokenIn: z.string().trim().min(1).max(32),
  tokenOut: z.string().trim().min(1).max(32),
  amountIn: z.union([z.string(), z.number()]).transform((v) => Number(v)),
  minimumAmountOut: z.union([z.string(), z.number()]).transform((v) => Number(v)),
}).refine((d) => d.tokenIn !== d.tokenOut, { message: "tokenIn and tokenOut must differ" })
  .refine((d) => Number.isFinite(d.amountIn) && d.amountIn > 0 && d.amountIn < 1e15, { message: "Invalid amountIn" })
  .refine((d) => Number.isFinite(d.minimumAmountOut) && d.minimumAmountOut >= 0, { message: "Invalid minimumAmountOut" });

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
    if (!parsed.success) {
      return json(400, { error: "Invalid input", details: parsed.error.flatten() });
    }
    const { tokenIn, tokenOut, amountIn, minimumAmountOut } = parsed.data;

    // Get quote
    const quoteResponse = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/dex-swap-quote`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${Deno.env.get("SUPABASE_ANON_KEY")}`,
      },
      body: JSON.stringify({ tokenIn, tokenOut, amountIn }),
    });
    const quote = await quoteResponse.json();
    if (!quoteResponse.ok || quote.error) {
      return json(400, { error: quote.error || "Unable to get swap quote" });
    }
    if (parseFloat(quote.amountOut) < minimumAmountOut) {
      return json(400, { error: "Slippage tolerance exceeded" });
    }

    const { data: pools } = await supabase.rpc("get_pool_by_tokens", {
      p_token0: tokenIn,
      p_token1: tokenOut,
    });
    if (!pools || pools.length === 0) return json(404, { error: "Pool not found for this token pair" });
    const pool = pools[0];

    let newReserve0: number, newReserve1: number;
    if (pool.token0_symbol === tokenIn) {
      newReserve0 = Number(pool.reserve0) + amountIn;
      newReserve1 = Number(pool.reserve1) - parseFloat(quote.amountOut);
    } else {
      newReserve0 = Number(pool.reserve0) - parseFloat(quote.amountOut);
      newReserve1 = Number(pool.reserve1) + amountIn;
    }
    const oldK = Number(pool.reserve0) * Number(pool.reserve1);
    const newK = newReserve0 * newReserve1;
    if (newK < oldK * 0.99) return json(400, { error: "Invalid swap: constant product violated" });
    if (newReserve0 <= 0 || newReserve1 <= 0) return json(400, { error: "Insufficient liquidity in pool" });

    const { error: updateError } = await supabase
      .from("pools")
      .update({
        reserve0: newReserve0,
        reserve1: newReserve1,
        volume_24h: Number(pool.volume_24h) + amountIn,
        updated_at: new Date().toISOString(),
      })
      .eq("id", pool.id);
    if (updateError) throw updateError;

    await supabase.from("transactions").insert({
      user_id: user.id,
      transaction_type: "swap",
      from_asset: tokenIn,
      to_asset: tokenOut,
      from_amount: amountIn,
      to_amount: parseFloat(quote.amountOut),
      price: parseFloat(quote.amountOut) / amountIn,
      gas_fee: parseFloat(quote.fee),
      slippage: quote.slippage,
      status: "confirmed",
      metadata: { pool_id: pool.id, price_impact: quote.priceImpact },
    });

    // Audit log (service role to bypass RLS)
    await admin.from("audit_log").insert({
      user_id: user.id,
      event_type: "dex_swap_executed",
      severity: "info",
      source: "dex-execute-swap",
      ip_address: clientIP,
      user_agent: req.headers.get("user-agent") ?? null,
      metadata: {
        pool_id: pool.id,
        tokenIn,
        tokenOut,
        amountIn,
        amountOut: quote.amountOut,
        price_impact: quote.priceImpact,
      },
    });

    const txHash = "0x" + crypto.getRandomValues(new Uint8Array(32))
      .reduce((s, b) => s + b.toString(16).padStart(2, "0"), "");

    return json(200, { success: true, txHash });
  } catch (error) {
    console.error("[SWAP] Error:", error);
    return json(500, { error: error instanceof Error ? error.message : "Unknown error" });
  }
});
