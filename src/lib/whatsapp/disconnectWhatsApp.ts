/**
 * Desconexão do WhatsApp.
 *
 * Antes existia só um update no próprio perfil. Como a conta pode ter perfis
 * duplicados (mesmo e-mail/carteira), a rotina de sincronização trazia o número
 * de volta ao recarregar a página e o Whaile continuava respondendo. A função
 * `disconnect_whatsapp` no servidor limpa o número em todos os registros.
 */
import { supabase } from "@/integrations/supabase/client";

export async function disconnectWhatsAppEverywhere(
  userId: string,
  knownPhone?: string | null,
): Promise<void> {
  const { data, error } = await supabase.rpc("disconnect_whatsapp" as any);
  if (error) throw error;

  const phone = (typeof data === "string" && data) || knownPhone || null;

  // Rede de segurança: garante que o próprio registro ficou limpo.
  await supabase
    .from("profiles")
    .update({ whatsapp_number: null } as any)
    .eq("user_id", userId);

  if (phone) {
    try {
      await supabase.functions.invoke("send-whatsapp", {
        body: {
          phone,
          message:
            "Seu WhatsApp foi desconectado da Whaile. A partir de agora o Whaile não responde mais por aqui e você não vai receber avisos neste número. Se não foi você, entre no site e conecte novamente.",
          type: "notification",
          userId,
        },
      });
    } catch (err) {
      console.error("[disconnectWhatsApp] aviso não enviado:", err);
    }
  }
}
