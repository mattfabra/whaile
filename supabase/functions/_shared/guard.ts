/**
 * Shared caller guard + rate limiting for edge functions.
 *
 * Two accepted caller identities:
 *  - end user: valid Supabase user JWT in the Authorization header
 *  - internal: server-to-server call carrying `x-internal-secret`
 *
 * Rate limiting is best-effort (per edge instance, in-memory) — it stops
 * anonymous abuse loops without adding a database round-trip.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

export type Caller =
  | { kind: "user"; userId: string }
  | { kind: "internal" }
  | { kind: "anonymous" };

const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";

/** Resolves who is calling. Never throws. */
export async function resolveCaller(req: Request): Promise<Caller> {
  const internalSecret = Deno.env.get("INTERNAL_SECRET");
  const provided = req.headers.get("x-internal-secret");
  if (internalSecret && provided && provided === internalSecret) {
    return { kind: "internal" };
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  // The publishable (anon) key is public — it identifies the project, not a user.
  if (!token || token === ANON_KEY || !SUPABASE_URL) return { kind: "anonymous" };

  try {
    const client = createClient(SUPABASE_URL, ANON_KEY);
    const { data, error } = await client.auth.getUser(token);
    if (error || !data?.user) return { kind: "anonymous" };
    return { kind: "user", userId: data.user.id };
  } catch {
    return { kind: "anonymous" };
  }
}

/** Convenience: user JWT or internal secret required. */
export async function requireCaller(req: Request): Promise<Caller | null> {
  const caller = await resolveCaller(req);
  return caller.kind === "anonymous" ? null : caller;
}

const buckets = new Map<string, { count: number; resetAt: number }>();

/** Returns true when the call is allowed. */
export function allowRate(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count++;
  return true;
}

export function clientKey(req: Request, suffix = ""): string {
  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  return `${ip}:${suffix}`;
}

/**
 * Per-IP rate limit for public/proxy functions.
 * Returns a 429 Response when the caller exceeded the budget, otherwise null.
 */
export function rateLimit(
  req: Request,
  corsHeaders: Record<string, string>,
  opts: { name: string; limit: number; windowMs?: number },
): Response | null {
  const windowMs = opts.windowMs ?? 60_000;
  if (allowRate(clientKey(req, opts.name), opts.limit, windowMs)) return null;
  return new Response(
    JSON.stringify({ error: "Rate limit exceeded. Tente novamente em instantes." }),
    {
      status: 429,
      headers: { ...corsHeaders, "Content-Type": "application/json", "Retry-After": "60" },
    },
  );
}

/**
 * Per-IP rate limit backed by the database (shared by every function instance,
 * survives restarts). Use for endpoints where abuse is costly (e.g. account
 * creation). Fails OPEN: if the database check errors, the call is allowed so a
 * database hiccup never blocks sign-in. Returns a 429 Response or null.
 */
export async function persistentRateLimit(
  req: Request,
  corsHeaders: Record<string, string>,
  opts: { name: string; limit: number; windowSeconds: number },
): Promise<Response | null> {
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!SUPABASE_URL || !serviceKey) return null;
  try {
    const admin = createClient(SUPABASE_URL, serviceKey);
    const { data, error } = await admin.rpc("edge_rate_limit_hit", {
      _key: clientKey(req, opts.name),
      _limit: opts.limit,
      _window_seconds: opts.windowSeconds,
    });
    if (error) {
      console.warn("[guard] persistent rate limit unavailable:", error.message);
      return null;
    }
    if (data === false) {
      return new Response(
        JSON.stringify({ error: "Rate limit exceeded. Tente novamente mais tarde." }),
        {
          status: 429,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "Retry-After": String(opts.windowSeconds),
          },
        },
      );
    }
  } catch (e) {
    console.warn("[guard] persistent rate limit error:", e);
  }
  return null;
}

/**
 * Cron/server-to-server only: accepts `x-cron-secret` (CRON_SECRET) or
 * `x-internal-secret` (INTERNAL_SECRET). Returns a 401 Response when neither matches.
 */
export function requireMachineCaller(
  req: Request,
  corsHeaders: Record<string, string>,
): Response | null {
  const cron = Deno.env.get("CRON_SECRET");
  const cronToken = Deno.env.get("CRON_TASK_TOKEN");
  const internal = Deno.env.get("INTERNAL_SECRET");
  const cronHeader = req.headers.get("x-cron-secret") ?? "";
  const internalHeader = req.headers.get("x-internal-secret") ?? "";
  const ok =
    (!!cron && cronHeader === cron) ||
    (!!cronToken && cronHeader === cronToken) ||
    (!!internal && internalHeader === internal);

  if (ok) return null;
  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/** Generic client-facing error message; full detail stays in the function logs. */
export function safeError(
  e: unknown,
  corsHeaders: Record<string, string>,
  context: string,
  status = 500,
): Response {
  console.error(`[${context}]`, e);
  return new Response(
    JSON.stringify({ error: "Erro interno. Tente novamente em instantes." }),
    { status, headers: { ...corsHeaders, "Content-Type": "application/json" } },
  );
}

