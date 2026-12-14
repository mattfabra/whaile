/**
 * Preferência da whaile (avisos proativos no app + WhatsApp).
 * localStorage cache + sync opcional com profiles.financial_agent_enabled.
 */
import { supabase } from "@/integrations/supabase/client";

const listeners = new Set<() => void>();
const cache = new Map<string, boolean>();

const keyFor = (owner: string) => `whaile.financialAgent.enabled.v1.${owner}`;

export function readFinancialAgentEnabled(owner: string | null | undefined): boolean {
  if (!owner) return true;
  if (cache.has(owner)) return cache.get(owner)!;
  try {
    const raw = localStorage.getItem(keyFor(owner));
    if (raw === "0" || raw === "false") {
      cache.set(owner, false);
      return false;
    }
  } catch {
    /* private mode */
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

/** Hydrate from server profile without wiping local preference if column missing. */
export function hydrateFinancialAgentFromProfile(
  owner: string,
  enabled: boolean | null | undefined,
): void {
  if (!owner || enabled == null) return;
  writeLocal(owner, !!enabled);
}

export async function setFinancialAgentEnabled(
  owner: string,
  enabled: boolean,
): Promise<void> {
  if (!owner) return;
  writeLocal(owner, enabled);
  try {
    await supabase
      .from("profiles")
      .update({
        financial_agent_enabled: enabled,
        financial_agent_enabled_at: new Date().toISOString(),
      } as any)
      .eq("user_id", owner);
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
