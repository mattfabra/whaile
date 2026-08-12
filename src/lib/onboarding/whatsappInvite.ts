import { supabase } from "@/integrations/supabase/client";

const STORAGE_KEY = "whaileWaOnboardingToken";

export interface WhatsAppInviteSession {
  phone: string;
  displayName: string | null;
  status: string;
}

/** Reads ?wa=TOKEN from the URL (or a previously stored token in this session). */
export function getWhatsAppInviteToken(): string | null {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("wa");
    if (fromUrl) {
      sessionStorage.setItem(STORAGE_KEY, fromUrl);
      return fromUrl;
    }
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearWhatsAppInviteToken() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* noop */
  }
}

/** Loads the pending WhatsApp signup session (phone + name informed to Alfred). */
export async function peekWhatsAppInvite(token: string): Promise<WhatsAppInviteSession | null> {
  try {
    const { data, error } = await supabase.functions.invoke("whatsapp-onboarding", {
      body: { action: "peek", token },
    });
    if (error || !data || (data as any).error) return null;
    return data as WhatsAppInviteSession;
  } catch {
    return null;
  }
}

/** Links the WhatsApp number to the freshly created profile and notifies the user on WhatsApp. */
export async function completeWhatsAppInvite(token: string, userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.functions.invoke("whatsapp-onboarding", {
      body: { action: "complete", token, userId },
    });
    if (error || !data || (data as any).error) return false;
    clearWhatsAppInviteToken();
    return true;
  } catch {
    return false;
  }
}
