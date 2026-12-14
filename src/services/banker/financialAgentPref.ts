/**
 * Preferência da whaile (avisos proativos no app + WhatsApp).
 * localStorage é a escolha explícita do usuário; o perfil só hidrata
 * quando ainda não há valor local (evita reativar ao fechar/abrir o chat).
 */
import { supabase } from "@/integrations/supabase/client";

const listeners = new Set<() => void>();
const cache = new Map<string, boolean>();

const keyFor = (owner: string) => `whaile.financialAgent.enabled.v1.${owner}`;

function readLocalRaw(owner: string): string | null {
  try {
    return localStorage.getItem(keyFor(owner));
  } catch {
    return null;
  }
}

function hasExplicitLocal(owner: string): boolean {
  const raw = readLocalRaw(owner);
  return raw === "0" || raw === "1" || raw === "false" || raw === "true";
}

export function readFinancialAgentEnabled(owner: string | null | undefined): boolean {
  if (!owner) return true;
  if (cache.has(owner)) return cache.get(owner)!;
  const raw = readLocalRaw(owner);
  if (raw === "0" || raw === "false") {
    cache.set(owner, false);
    return false;
  }
  if (raw === "1" || raw === "true") {
    cache.set(owner, true);
    return true;
  }
  cache.set(owner, true);
  return true;
}

function writeLocal(owner: string, enabled: boolean) {
  try {
    localStorage.setItem(keyFor(owner), enabled ? "1" : "0");
  } catch {
    /* ignore */
  }
  cache.set(owner, enabled);
  listeners.forEach((l) => l());
  window.dispatchEvent(
    new CustomEvent("whaile-financial-agent-changed", { detail: { owner, enabled } }),
  );
}

/**
 * Hidrata do servidor só se o usuário ainda não escolheu no dispositivo.
 * Não sobrescreve pause/liga explícitos (ex.: ao fechar e reabrir o chat).
 */
export function hydrateFinancialAgentFromProfile(
  owner: string,
  enabled: boolean | null | undefined,
): void {
  if (!owner || enabled == null) return;
  if (hasExplicitLocal(owner)) return;
  writeLocal(owner, !!enabled);
}

export async function setFinancialAgentEnabled(
  owner: string,
  enabled: boolean,
): Promise<void> {
  if (!owner) return;
  writeLocal(owner, enabled);
  try {
    const { error } = await supabase
      .from("profiles")
      .update({
        financial_agent_enabled: enabled,
        financial_agent_enabled_at: new Date().toISOString(),
      } as any)
      .eq("user_id", owner);
    if (error) console.warn("[financialAgentPref] sync error", error.message);
  } catch (e) {
    console.warn("[financialAgentPref] sync failed", e);
  }
}

export async function setWhatsAppAlertsConsent(
  owner: string,
  consent: boolean,
): Promise<void> {
  if (!owner) return;
  const patch = consent
    ? {
        whatsapp_messages_consent_at: new Date().toISOString(),
        whatsapp_messages_opted_out_at: null,
        financial_agent_enabled: true,
        financial_agent_enabled_at: new Date().toISOString(),
      }
    : {
        whatsapp_messages_opted_out_at: new Date().toISOString(),
      };
  const { error } = await supabase.from("profiles").update(patch as any).eq("user_id", owner);
  if (error) throw error;
  if (consent) writeLocal(owner, true);
}

export function subscribeFinancialAgent(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
