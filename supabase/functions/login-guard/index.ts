// Rate limit de login: conta tentativas por e-mail e por IP em `login_attempts`.
// Não executa o login — apenas autoriza a tentativa e registra o resultado.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { rateLimit, safeError } from "../_shared/guard.ts";

const MAX_FAILURES = 5;
const WINDOW_MINUTES = 15;

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const guard = rateLimit(req, corsHeaders, { name: "login-guard", limit: 30 });
  if (guard) return guard;

  try {
    const body = await req.json().catch(() => ({}));
    const action = body?.action === "record" ? "record" : "check";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase().slice(0, 200) : "";
    const success = body?.success === true;
    const reason = typeof body?.reason === "string" ? body.reason.slice(0, 200) : null;

    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return new Response(JSON.stringify({ error: "E-mail inválido" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;
    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );
    const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();

    if (action === "record") {
      await admin.from("login_attempts").insert({
        email,
        ip_address: ip,
        success,
        failure_reason: success ? null : reason,
      });
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { count } = await admin
      .from("login_attempts")
      .select("id", { count: "exact", head: true })
      .eq("email", email)
      .eq("success", false)
      .gte("created_at", since);

    const failures = count ?? 0;
    const blocked = failures >= MAX_FAILURES;

    return new Response(
      JSON.stringify({
        allowed: !blocked,
        remaining: Math.max(0, MAX_FAILURES - failures),
        retryAfterMinutes: blocked ? WINDOW_MINUTES : 0,
      }),
      { status: blocked ? 429 : 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return safeError(e, corsHeaders, "login-guard");
  }
});
