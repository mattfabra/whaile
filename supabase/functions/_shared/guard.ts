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
