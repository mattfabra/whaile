import { supabase } from "@/integrations/supabase/client";

/** Digits-only BR WhatsApp (adds 55 when missing). */
export function normalizeWhatsAppDigits(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.length < 10) return null;
  if (!digits.startsWith("55")) digits = `55${digits}`;
  if (digits.length < 12 || digits.length > 13) return null;
  return digits;
}

export type ClaimWhatsAppResult =
  | { ok: true; phone: string }
  | { ok: false; reason: "invalid" | "taken" | "error"; message: string };

/**
 * One WhatsApp number per user via SECURITY DEFINER RPC.
 * Does not set proactive-message consent — only claims the number.
 */
export async function claimWhatsAppNumber(
  _userId: string,
  rawPhone: string,
): Promise<ClaimWhatsAppResult> {
  const phone = normalizeWhatsAppDigits(rawPhone);
  if (!phone) {
    return { ok: false, reason: "invalid", message: "Digite um número de WhatsApp válido com DDD" };
  }

  const { data, error } = await supabase.rpc("claim_whatsapp_number" as any, {
    _phone: phone,
  });

  if (error) {
    const msg = `${error.message || ""} ${error.details || ""} ${error.hint || ""}`.toLowerCase();
    if (msg.includes("whatsapp_taken") || (error as { code?: string }).code === "23505") {
      return {
        ok: false,
        reason: "taken",
        message: "Esse WhatsApp já está conectado em outra conta.",
      };
    }
    if (msg.includes("invalid_phone")) {
      return { ok: false, reason: "invalid", message: "Digite um número de WhatsApp válido com DDD" };
    }
    console.error("[claimWhatsAppNumber]", error);
    return { ok: false, reason: "error", message: "Erro ao conectar WhatsApp" };
  }

  return { ok: true, phone: (typeof data === "string" && data) || phone };
}
