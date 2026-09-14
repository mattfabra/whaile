/**
 * whatsapp-disconnect — desliga o WhatsApp do usuário de verdade.
 *
 * O mesmo número pode estar gravado em mais de um perfil (contas antigas do
 * mesmo usuário). Se limparmos só o perfil atual, o webhook continua achando
 * outro perfil com aquele número e o Alfred segue respondendo. Aqui limpamos
 * todos os perfis com aquele número e avisamos o usuário no WhatsApp.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getWhatsAppProvider, normalizePhone } from "../_shared/whatsapp/provider.ts";

serve(async (req: Request) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) return json({ error: "Unauthorized" }, 401);

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userData } = await userClient.auth.getUser();
    const userId = userData?.user?.id;
    if (!userId) return json({ error: "Unauthorized" }, 401);

    const admin = createClient(supabaseUrl, serviceKey);

    const { data: profile } = await admin
      .from("profiles")
      .select("whatsapp_number, display_name")
      .eq("user_id", userId)
      .maybeSingle();

    const phone = normalizePhone(profile?.whatsapp_number || "");
    if (!phone) {
      await admin.from("profiles").update({ whatsapp_number: null }).eq("user_id", userId);
      return json({ success: true, cleared: 0 });
    }

    const candidates = new Set<string>([phone]);
    if (phone.startsWith("55")) candidates.add(phone.slice(2));
    else candidates.add(`55${phone}`);

    const { error } = await admin
      .from("profiles")
      .update({ whatsapp_number: null })
      .in("whatsapp_number", [...candidates]);
    if (error) return json({ error: error.message }, 500);

    // Sessões de onboarding pendentes desse número não podem reconectar sozinhas.
    await admin
      .from("whatsapp_onboarding_sessions")
      .update({ status: "cancelled" })
      .in("phone", [...candidates])
      .neq("status", "completed");

    try {
      const provider = getWhatsAppProvider();
      const name = profile?.display_name ? `${profile.display_name}, ` : "";
      await provider.sendText(
        phone,
        `${name}seu WhatsApp foi desconectado da Whaile.\n\n` +
          "A partir de agora eu não vou mais responder nem enviar avisos por aqui. " +
          "Se não foi você, entre no app e conecte novamente em Configurações.",
      );
    } catch (e) {
      console.error("[whatsapp-disconnect] aviso não enviado:", e);
    }

    return json({ success: true });
  } catch (e) {
    console.error("whatsapp-disconnect error:", e);
    return json({ error: (e as Error).message }, 500);
  }
});
