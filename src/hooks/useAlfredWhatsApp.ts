import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { uiT } from "@/lib/i18n/messages";

export interface WhatsAppAction {
  type: "whatsapp_action";
  action: "send_message" | "enable_daily_news";
  whatsappMessage: string;
  summary?: string;
}

export function useAlfredWhatsApp() {
  const { profile, user } = useAuth();

  const sendWhatsAppMessage = useCallback(
    async (message: string) => {
      const phone = profile?.whatsapp_number;
      if (!phone) {
        toast.error(uiT("whatsapp.toast.notConnected"));
        return false;
      }

      try {
        const { error } = await supabase.functions.invoke("send-whatsapp", {
          body: {
            phone,
            message,
            type: "alfred_notification",
            userId: user?.id || null,
          },
        });

        if (error) throw error;
        toast.success(uiT("whatsapp.toast.sent"));
        return true;
      } catch (e) {
        console.error("WhatsApp send error:", e);
        toast.error(uiT("whatsapp.toast.sendError"));
        return false;
      }
    },
    [profile, user]
  );

  const handleWhatsAppAction = useCallback(
    async (action: WhatsAppAction) => {
      if (action.action === "send_message" && action.whatsappMessage) {
        return sendWhatsAppMessage(action.whatsappMessage);
      }
      return false;
    },
    [sendWhatsAppMessage]
  );

  const sendOperationNotification = useCallback(
    async (operationSummary: string) => {
      const phone = profile?.whatsapp_number;
      if (!phone) return; // silently skip if no WhatsApp

      const message = `Whaile | ${operationSummary}`;
      try {
        await supabase.functions.invoke("send-whatsapp", {
          body: {
            phone,
            message,
            type: "operation_confirmation",
            userId: user?.id || null,
          },
        });
      } catch (e) {
        console.error("WhatsApp operation notification error:", e);
      }
    },
    [profile, user]
  );

  return {
    sendWhatsAppMessage,
    handleWhatsAppAction,
    sendOperationNotification,
    hasWhatsApp: !!profile?.whatsapp_number,
  };
}
