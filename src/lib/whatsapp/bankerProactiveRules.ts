/** Regras puras do private banker (espelho da edge function). */

export function withinBankerQuietHours(hourBrt: number): boolean {
  return hourBrt < 8 || hourBrt >= 21;
}

export function isBankerStopCommand(text: string): boolean {
  const normalized = text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase();
  return /^(parar|pare|stop|cancelar avisos|cancela avisos|desligar avisos|nao quero mais avisos)$/.test(
    normalized,
  );
}

export function normalizeBankerPhone(phone: string | null | undefined): string {
  return String(phone || "").replace(/\D/g, "");
}

/** Um envio por WhatsApp: vários perfis com o mesmo número colapsam em um. */
export function dedupeBankerProfilesByPhone<T extends {
  whatsapp_number: string | null;
  wallet_address?: string | null;
  whatsapp_messages_consent_at?: string | null;
}>(rows: T[]): T[] {
  const best = new Map<string, T>();
  for (const row of rows) {
    const phone = normalizeBankerPhone(row.whatsapp_number);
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

/** Tópicos já enviados ao número nos últimos dias saem da fila (evita spam). */
export function filterFreshBankerTopics<T extends string>(
  available: T[],
  recentTopics: Iterable<string>,
): T[] {
  const recent = new Set(recentTopics);
  const fresh = available.filter((t) => !recent.has(t));
  return fresh.length ? fresh : available;
}
