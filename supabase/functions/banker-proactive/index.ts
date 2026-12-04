/**
 * Private banker proativo via WhatsApp (Z-API).
 * Elegível: tem WhatsApp conectado e não pediu opt-out ("parar").
 * Conectar o número (ou entrar com consentimento padrão) registra consent_at.
 * Limites: 1 mensagem/dia + 1 resumo semanal por número (não por user_id —
 * o mesmo WhatsApp pode ter vários perfis); não repete o mesmo tópico em 7 dias;
 * só entre 8h–21h (America/Sao_Paulo).
 * Envio marcado apenas após OK de send-whatsapp. Sem lembrete de IR.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { requireMachineCaller, rateLimit } from "../_shared/guard.ts";
import { fetchUsdBrlRate } from "../_shared/fx.ts";
import { buildServerSnapshot } from "../_shared/alfred/serverSnapshot.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const DISCLAIMER =
  "\n\nIsso não é recomendação de investimento. A decisão e a assinatura são suas. Criptoativos podem perder todo o valor.\nPara parar estes avisos, responda *parar*.";

function brtParts(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    hour: "numeric",
    minute: "numeric",
    weekday: "short",
    hour12: false,
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || "";
  return {
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    weekday: get("weekday"), // Sun Mon ...
  };
}

function withinQuietHours(hour: number) {
  return hour < 8 || hour >= 21;
}

function brl(n: number) {
  return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

async function sendWhatsApp(
  phone: string,
  message: string,
  userId: string,
  walletAddress: string | null,
): Promise<boolean> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  try {
    const res = await fetch(`${supabaseUrl}/functions/v1/send-whatsapp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${anonKey}`,
        "x-internal-secret": Deno.env.get("INTERNAL_SECRET") ?? "",
      },
      body: JSON.stringify({
        phone,
        message,
        type: "banker_proactive",
        userId,
        walletAddress,
      }),
    });
    if (!res.ok) console.error("[banker-proactive] send-whatsapp falhou:", res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error("[banker-proactive] send erro:", e);
    return false;
  }
}

async function fetchFearGreed(): Promise<number | null> {
  try {
    const res = await fetch("https://api.alternative.me/fng/?limit=1");
    if (!res.ok) return null;
    const json = await res.json();
    const v = Number(json?.data?.[0]?.value);
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

type Topic =
  | "weekly_summary"
  | "concentration"
  | "usdbrl"
  | "fear_greed"
  | "idle_cash"
  | "portfolio_milestone"
  | "lending_rate"
  | "education";

function pickDailyTopic(seed: string, available: Topic[]): Topic | null {
  if (!available.length) return null;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return available[h % available.length];
}

function normalizePhone(phone: string | null | undefined): string {
  return String(phone || "").replace(/\D/g, "");
}

/** Um perfil por telefone: prefere quem tem carteira + consentimento mais recente. */
function dedupeProfilesByPhone<T extends {
  user_id: string;
  whatsapp_number: string | null;
  wallet_address?: string | null;
  whatsapp_messages_consent_at?: string | null;
}>(rows: T[]): T[] {
  const best = new Map<string, T>();
  for (const row of rows) {
    const phone = normalizePhone(row.whatsapp_number);
    if (!phone) continue;
    const prev = best.get(phone);
    if (!prev) {
      best.set(phone, row);
      continue;
    }
    const score = (p: T) =>
      (p.wallet_address ? 2 : 0) + (p.whatsapp_messages_consent_at ? 1 : 0);
    if (score(row) > score(prev)) best.set(phone, row);
  }
  return [...best.values()];
}

// deno-lint-ignore no-explicit-any
function buildMessage(topic: Topic, ctx: any): string | null {
  const name = ctx.name || "você";
  if (topic === "weekly_summary") {
    const total = ctx.totalBrl;
    if (!(typeof total === "number" && Number.isFinite(total) && total > 0)) return null;
    return (
      `🐳 *whaile · resumo da semana*\n\n` +
      `Oi, ${name}. Sua carteira está em torno de *R$ ${brl(total)}* agora.\n` +
      `Use isso só como um marco — números mudam o tempo todo.` +
      DISCLAIMER
    );
  }
  if (topic === "concentration") {
    const top = ctx.topHolding;
    if (!top?.symbol || !(top.pct >= 40)) return null;
    return (
      `🐳 *whaile · concentração*\n\n` +
      `${name}, cerca de *${Math.round(top.pct)}%* do que aparece na carteira está em *${top.symbol}*.\n` +
      `Só um aviso para você olhar a concentração — não é pedido para comprar ou vender.` +
      DISCLAIMER
    );
  }
  if (topic === "usdbrl") {
    const rate = ctx.usdBrl;
    if (!(rate > 0)) return null;
    return (
      `🐳 *whaile · dólar*\n\n` +
      `O USDBRL está em torno de *R$ ${brl(rate)}* agora.\n` +
      `Isso afeta o valor em reais do que você tem em dólar — sem recomendação nem previsão.` +
      DISCLAIMER
    );
  }
  if (topic === "fear_greed") {
    const fg = ctx.fearGreed;
    if (fg == null) return null;
    if (fg > 25 && fg < 75) return null;
    const label = fg <= 25 ? "medo extremo" : "ganância extrema";
    return (
      `🐳 *whaile · Fear & Greed*\n\n` +
      `O índice está em *${fg}* (${label}).\n` +
      `É um termômetro de sentimento do mercado, não um sinal de compra ou venda.` +
      DISCLAIMER
    );
  }
  if (topic === "idle_cash") {
    const cash = ctx.usdcBrl;
    if (!(cash >= 50)) return null;
    return (
      `🐳 *whaile · caixa*\n\n` +
      `${name}, há cerca de *R$ ${brl(cash)}* em stablecoin ociosa na carteira.\n` +
      `Cenários possíveis (só informação): manter liquidez, emprestar em protocolo (com risco) ou diversificar. A escolha é sua.` +
      DISCLAIMER
    );
  }
  if (topic === "portfolio_milestone") {
    const total = ctx.totalBrl;
    if (!(total >= 1000)) return null;
    return (
      `🐳 *whaile · marco*\n\n` +
      `${name}, sua carteira cruzou a faixa de *R$ ${brl(total)}* na leitura atual.\n` +
      `Marcos ajudam a acompanhar — não são meta nem recomendação.` +
      DISCLAIMER
    );
  }
  if (topic === "lending_rate") {
    const lend = ctx.lending;
    if (!lend?.token || !(lend.apy > 0)) return null;
    return (
      `🐳 *whaile · rendimento*\n\n` +
      `Sua posição de emprestar em *${lend.token}* mostra APY estimado perto de *${lend.apy.toFixed(1)}%* a.a. (fonte do protocolo).\n` +
      `Taxas mudam; isso não é garantia de rendimento.` +
      DISCLAIMER
    );
  }
  if (topic === "education") {
    return (
      `🐳 *whaile · educação*\n\n` +
      `${name}, lembrete rápido: na whaile você assina cada operação. A whaile IA informa e prepara; não recomenda.\n` +
      `Se algo na carteira confundir, pergunte no chat ou aqui no WhatsApp.` +
      DISCLAIMER
    );
  }
  return null;
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Cron do Dashboard usa Bearer anon (como morning-call); máquina usa x-cron-secret.
    const machine = requireMachineCaller(req, corsHeaders);
    if (machine) {
      const guard = rateLimit(req, corsHeaders, { name: "banker-proactive", limit: 6, windowMs: 300_000 });
      if (guard) return guard;
    }

    const { hour, weekday } = brtParts();
    if (withinQuietHours(hour)) {
      return new Response(JSON.stringify({ skipped: "quiet_hours", hour }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL") || "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "",
    );

    const { data: profileRows, error } = await admin
      .from("profiles")
      .select(
        "user_id, display_name, username, wallet_address, whatsapp_number, whatsapp_messages_consent_at, whatsapp_messages_opted_out_at",
      )
      .not("whatsapp_number", "is", null)
      .is("whatsapp_messages_opted_out_at", null)
      .limit(400);

    if (error) throw error;
    const profiles = dedupeProfilesByPhone(profileRows || []);
    if (!profiles.length) {
      return new Response(JSON.stringify({ sent: 0, reason: "no_whatsapp_users" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const usdBrl = await fetchUsdBrlRate().catch(() => null);
    const fearGreed = await fetchFearGreed();
    const dayKey = new Date().toISOString().slice(0, 10);
    const isSunday = weekday === "Sun";
    let sent = 0;
    const details: Array<{ userId: string; kind: string; topic: string; phone: string }> = [];
    const phonesSentThisRun = new Set<string>();

    for (const profile of profiles) {
      const phone = normalizePhone(profile.whatsapp_number);
      if (!phone) continue;
      if (profile.whatsapp_messages_opted_out_at) continue;
      // Mesmo número nunca recebe mais de uma mensagem nesta execução.
      if (phonesSentThisRun.has(phone)) continue;

      const sinceDay = new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString();
      const sinceTopic = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      // Dedup por telefone (não só user_id): perfis duplicados compartilham o WhatsApp.
      const { data: recentByPhone } = await admin
        .from("banker_proactive_sends")
        .select("id, kind, topic, sent_at")
        .eq("phone", phone)
        .gte("sent_at", sinceTopic)
        .order("sent_at", { ascending: false })
        .limit(30);

      const recent = recentByPhone || [];
      const hadDaily = recent.some((r: { kind: string; sent_at: string }) =>
        r.kind === "daily" && r.sent_at >= sinceDay
      );
      const hadWeekly = recent.some((r: { kind: string; sent_at: string }) =>
        r.kind === "weekly" && r.sent_at >= sinceDay
      );
      const recentTopics = new Set(
        recent
          .filter((r: { kind: string }) => r.kind === "daily")
          .map((r: { topic: string }) => r.topic)
          .filter(Boolean),
      );

      // deno-lint-ignore no-explicit-any
      let snapshot: any = null;
      try {
        snapshot = profile.wallet_address
          ? await buildServerSnapshot(admin, profile.wallet_address)
          : null;
      } catch (e) {
        console.warn("[banker-proactive] snapshot", profile.user_id, e);
      }

      const holdings = Array.isArray(snapshot?.tokens) ? snapshot.tokens : [];
      const totalBrl = Number(snapshot?.totalValueBrl ?? snapshot?.portfolioValueBrl ?? 0);
      let top: { symbol: string; pct: number } | null = null;
      if (totalBrl > 0 && holdings.length) {
        for (const t of holdings) {
          const v = Number(t.valueBrl ?? t.currentBrl ?? 0);
          if (!(v > 0)) continue;
          const pct = (v / totalBrl) * 100;
          if (!top || pct > top.pct) top = { symbol: String(t.symbol || "?"), pct };
        }
      }
      const usdc = holdings.find((t: { symbol?: string }) => String(t.symbol || "").toUpperCase() === "USDC");
      const usdcBrl = Number(usdc?.valueBrl ?? usdc?.currentBrl ?? 0);
      const lending = Array.isArray(snapshot?.lendingPositions) ? snapshot.lendingPositions[0] : null;

      const ctx = {
        name: profile.display_name || profile.username || "você",
        totalBrl: Number.isFinite(totalBrl) ? totalBrl : null,
        topHolding: top,
        usdBrl: typeof usdBrl === "number" ? usdBrl : null,
        fearGreed,
        usdcBrl: Number.isFinite(usdcBrl) ? usdcBrl : 0,
        lending: lending
          ? { token: lending.token || lending.symbol, apy: Number(lending.apy ?? lending.apyPct ?? 0) }
          : null,
      };

      // Semanal (domingo): um resumo se ainda não enviou na janela
      if (isSunday && hour >= 10 && hour < 12 && !hadWeekly) {
        const msg = buildMessage("weekly_summary", ctx);
        if (msg) {
          const ok = await sendWhatsApp(phone, msg, profile.user_id, profile.wallet_address);
          if (ok) {
            phonesSentThisRun.add(phone);
            await admin.from("banker_proactive_sends").insert({
              user_id: profile.user_id,
              kind: "weekly",
              topic: "weekly_summary",
              phone,
              message_preview: msg.slice(0, 180),
            });
            sent++;
            details.push({ userId: profile.user_id, kind: "weekly", topic: "weekly_summary", phone });
          }
        }
        continue;
      }

      if (hadDaily) continue;

      const available: Topic[] = ["education"];
      if (ctx.topHolding && ctx.topHolding.pct >= 40) available.push("concentration");
      if (ctx.usdBrl) available.push("usdbrl");
      if (fearGreed != null && (fearGreed <= 25 || fearGreed >= 75)) available.push("fear_greed");
      if (ctx.usdcBrl >= 50) available.push("idle_cash");
      if (ctx.totalBrl && ctx.totalBrl >= 1000) available.push("portfolio_milestone");
      if (ctx.lending?.apy && ctx.lending.apy > 0) available.push("lending_rate");

      // Não repete tópico enviado a este número nos últimos 7 dias.
      const fresh = available.filter((t) => !recentTopics.has(t));
      const pool = fresh.length ? fresh : available;
      const topic = pickDailyTopic(`${phone}:${dayKey}`, pool);
      if (!topic) continue;
      const message = buildMessage(topic, ctx);
      if (!message) continue;

      const ok = await sendWhatsApp(phone, message, profile.user_id, profile.wallet_address);
      if (!ok) continue;

      phonesSentThisRun.add(phone);
      await admin.from("banker_proactive_sends").insert({
        user_id: profile.user_id,
        kind: "daily",
        topic,
        phone,
        message_preview: message.slice(0, 180),
      });
      sent++;
      details.push({ userId: profile.user_id, kind: "daily", topic, phone });
    }

    return new Response(JSON.stringify({ sent, details, hour, weekday }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[banker-proactive]", e);
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
