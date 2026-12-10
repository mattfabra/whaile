/**
 * Preferência local do Agente financeiro (banker proativo no app).
 * Default: ligado. WhatsApp continua na regra de consentimento separada.
 */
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

export function setFinancialAgentEnabled(owner: string, enabled: boolean): void {
  if (!owner) return;
  try {
    localStorage.setItem(keyFor(owner), enabled ? "1" : "0");
  } catch {
    /* ignore */
  }
  cache.set(owner, enabled);
  listeners.forEach((l) => l());
  window.dispatchEvent(new CustomEvent("whaile-financial-agent-changed", { detail: { owner, enabled } }));
}

export function subscribeFinancialAgent(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
