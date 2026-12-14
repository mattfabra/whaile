import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { requireMachineCaller, rateLimit } from "../_shared/guard.ts";
import { createConfirmationLink } from "../_shared/alfred/handleInbound.ts";
import { getWhatsAppProvider } from "../_shared/whatsapp/provider.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const BATCH_SIZE = 25;

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function computeNextRun(row: any): string {
  const base = new Date();
  if (row.frequency === "weekly") {
    const target = Math.min(Math.max(Number(row.day_of_week ?? 1), 0), 6);
    const next = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), 12, 0, 0));
    let delta = (target - next.getUTCDay() + 7) % 7;
    if (delta === 0) delta = 7;
    next.setUTCDate(next.getUTCDate() + delta);
    return next.toISOString();
  }
  const day = Math.min(Math.max(Number(row.day_of_month ?? 5), 1), 28);
  const next = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + 1, day, 12, 0, 0));
  return next.toISOString();
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // O cron atual (pg_cron) chama esta função só com a chave anon, sem
  // x-cron-secret. Por isso chamadas sem segredo continuam aceitas, mas com
  // limite de uso. A função só processa aportes vencidos e avança a agenda
  // antes de enviar, então uma chamada externa não duplica nada. Para exigir o
  // segredo, o cron precisa enviar `x-cron-secret` primeiro (ver docs/whaile-analise.md).
  const machine = requireMachineCaller(req, corsHeaders);
  if (machine) {
    const guard = rateLimit(req, corsHeaders, { name: "scheduled-investments", limit: 6, windowMs: 300_000 });
    if (guard) return guard;
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL") || "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || ""
  );
  const provider = getWhatsAppProvider();

  try {
    const { data: due, error } = await admin
      .from("scheduled_investments")
      .select("*")
      .eq("status", "active")
      .lte("next_run_at", new Date().toISOString())
      .order("next_run_at", { ascending: true })
      .limit(BATCH_SIZE);

    if (error) throw error;

    let sent = 0;

    for (const row of due || []) {
      // Marca o avanço da agenda ANTES de enviar: uma reexecução do cron não
      // repete o mesmo aporte, mesmo se o envio falhar.
      const { data: claimed } = await admin
        .from("scheduled_investments")
        .update({ next_run_at: computeNextRun(row), last_run_at: new Date().toISOString() })
        .eq("id", row.id)
        .eq("next_run_at", row.next_run_at)
        .select("id");

      if (!claimed?.length) continue;

      const { data: profile } = await admin
        .from("profiles")
        .select("user_id, wallet_address, display_name, username, whatsapp_number")
        .eq("user_id", row.user_id)
        .maybeSingle();

      if (!profile?.whatsapp_number || !profile?.wallet_address) continue;

      const link = await createConfirmationLink(admin, profile, row.operation_data);
      if (!link) {
        await provider.sendText(
          profile.whatsapp_number,
          `Chegou o dia do seu aporte de ${brl(Number(row.amount_brl))} em ${row.label || "seu investimento"}, mas não consegui gerar o link agora. Me chama aqui que eu refaço.`
        );
        continue;
      }

      const message = [
        `*Seu aporte programado chegou*`,
        `${brl(Number(row.amount_brl))} em ${row.label || link.label}`,
        "",
        link.summary || "",
        "Confirme e assine com segurança na Whaile:",
        link.url,
        "",
        "O link vale por 15 minutos. Se preferir pular este mês, é só ignorar.",
      ]
        .filter((l) => l !== "")
        .join("\n");

      await provider.sendText(profile.whatsapp_number, message);
      sent++;
    }

    return new Response(JSON.stringify({ processed: due?.length || 0, sent }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[scheduled-investments] erro:", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
