/**
 * Bootstrap a Supabase Auth session when client `signInAnonymously()` is
 * disabled (`anonymous_provider_disabled`).
 *
 * Mirrors the old anonymous signup: creates a fresh authenticated user and
 * returns a one-time token_hash the browser exchanges via `verifyOtp`.
 * Wallet reclaim stays on `claim_identity` after the session exists.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { persistentRateLimit, rateLimit, safeError } from "../_shared/guard.ts";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const limited = rateLimit(req, corsHeaders, { name: "ensure-auth-session", limit: 20 });
  if (limited) return limited;

  // Limite persistente por IP: cada chamada cria um usuário real. Generoso o
  // bastante para redes compartilhadas (várias pessoas no mesmo IP).
  const limitedPersistent = await persistentRateLimit(req, corsHeaders, {
    name: "ensure-auth-session",
    limit: 40,
    windowSeconds: 3600,
  });
  if (limitedPersistent) return limitedPersistent;

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !serviceKey) {
      return new Response(JSON.stringify({ error: "Auth bridge misconfigured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const email = `anon_${crypto.randomUUID().replace(/-/g, "")}@users.whaile.local`;

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: {
        provider: "whaile_session_bridge",
        is_anonymous_bridge: true,
      },
      app_metadata: {
        provider: "whaile_session_bridge",
      },
    });

    if (createError || !created.user) {
      console.error("[ensure-auth-session] createUser failed:", createError);
      return new Response(JSON.stringify({ error: "Failed to create session user" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
    });

    const tokenHash = linkData?.properties?.hashed_token;
    if (linkError || !tokenHash) {
      console.error("[ensure-auth-session] generateLink failed:", linkError);
      return new Response(JSON.stringify({ error: "Failed to issue session token" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        token_hash: tokenHash,
        type: "email",
        user_id: created.user.id,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return safeError(e, corsHeaders, "ensure-auth-session");
  }
});
