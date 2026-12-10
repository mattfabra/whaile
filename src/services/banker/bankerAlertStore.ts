/**
 * Store local owner-scoped de alertas do banker (badge + dedupe no app).
 * Não executa operações; só persiste avisos já gerados.
 */

import type { BankerEvent } from "@/lib/banker/agentRules";

const PREFIX = "whaile.bankerAlerts.v1.";
const DEDUPE_PREFIX = "whaile.bankerDedupe.v1.";
const DEDUPE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface StoredBankerAlert extends BankerEvent {
  id: string;
  createdAt: string;
  read: boolean;
}

function storageKey(owner: string) {
  return PREFIX + owner;
}

function dedupeKey(owner: string) {
  return DEDUPE_PREFIX + owner;
}

export function readBankerAlerts(owner: string | null): StoredBankerAlert[] {
  if (!owner) return [];
  try {
    const raw = localStorage.getItem(storageKey(owner));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeBankerAlerts(owner: string, alerts: StoredBankerAlert[]) {
  try {
    localStorage.setItem(storageKey(owner), JSON.stringify(alerts.slice(-40)));
  } catch {
    /* quota */
  }
}

export function unreadBankerCount(owner: string | null): number {
  return readBankerAlerts(owner).filter((a) => !a.read).length;
}

export function markBankerAlertsRead(owner: string | null) {
  if (!owner) return;
  const next = readBankerAlerts(owner).map((a) => ({ ...a, read: true }));
  writeBankerAlerts(owner, next);
  window.dispatchEvent(new CustomEvent("whaile-banker-alerts-changed", { detail: { owner } }));
}

function readDedupeMap(owner: string): Record<string, number> {
  try {
    const raw = localStorage.getItem(dedupeKey(owner));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeDedupeMap(owner: string, map: Record<string, number>) {
  try {
    localStorage.setItem(dedupeKey(owner), JSON.stringify(map));
  } catch {
    /* quota */
  }
}

export function recentBankerDedupeKeys(owner: string | null, now = Date.now()): string[] {
  if (!owner) return [];
  const map = readDedupeMap(owner);
  const fresh: Record<string, number> = {};
  const keys: string[] = [];
  for (const [k, ts] of Object.entries(map)) {
    if (typeof ts === "number" && now - ts < DEDUPE_TTL_MS) {
      fresh[k] = ts;
      keys.push(k);
    }
  }
  writeDedupeMap(owner, fresh);
  return keys;
}

/** Insere alertas novos (respeita dedupe). Retorna os que foram de fato adicionados. */
export function pushBankerAlerts(
  owner: string | null,
  events: BankerEvent[],
): StoredBankerAlert[] {
  if (!owner || !events.length) return [];
  const recent = new Set(recentBankerDedupeKeys(owner));
  const existing = readBankerAlerts(owner);
  const existingKeys = new Set(existing.map((a) => a.dedupeKey));
  const added: StoredBankerAlert[] = [];
  const dedupe = readDedupeMap(owner);
  const now = Date.now();

  for (const ev of events) {
    if (recent.has(ev.dedupeKey) || existingKeys.has(ev.dedupeKey)) continue;
    const row: StoredBankerAlert = {
      ...ev,
      id: `banker-${now}-${added.length}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date(now).toISOString(),
      read: false,
    };
    added.push(row);
    existingKeys.add(ev.dedupeKey);
    dedupe[ev.dedupeKey] = now;
  }

  if (!added.length) return [];
  writeBankerAlerts(owner, [...existing, ...added]);
  writeDedupeMap(owner, dedupe);
  window.dispatchEvent(
    new CustomEvent("whaile-banker-alerts", { detail: { owner, alerts: added } }),
  );
  window.dispatchEvent(new CustomEvent("whaile-banker-alerts-changed", { detail: { owner } }));
  return added;
}
