import { calculatePortfolioPnl, type PortfolioPnl } from './portfolioPnl';

export interface ReferenceHolding {
  id: string;
  symbol: string;
  amount: number;
  currentBrl: number | null;
  costBrl?: number | null;
}
export interface ReferenceLot {
  amount: number;
  costBrl: number;
  observedAt: string;
  reference: boolean;
}
export interface ReferenceLedger {
  startedAt: string;
  lots: Record<string, ReferenceLot>;
  processed: string[];
}
export interface ReferenceSwap {
  signature: string;
  at: string;
  fromId: string;
  toId: string;
  fromAmount: number;
  toAmount: number;
}
const PREFIX = 'whaile:portfolio-reference:v1:';
const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;
export function readReferenceLedger(owner: string): ReferenceLedger | null {
  try {
    const value = JSON.parse(localStorage.getItem(PREFIX + owner) || 'null');
    if (!value || !Number.isFinite(Date.parse(value.startedAt)) || !value.lots || !Array.isArray(value.processed)) return null;
    for (const lot of Object.values(value.lots) as ReferenceLot[]) {
      if (!positive(lot.amount) || !positive(lot.costBrl) || !Number.isFinite(Date.parse(lot.observedAt))) return null;
    }
    return value;
  } catch { return null; }
}
/**
 * Lê o livro de custo de uma carteira para exibição.
 * O publicador (AlfredSnapshotPublisher) grava em `${userId}:${carteira}`; versões
 * antigas usavam só a carteira. Sem encontrar nenhuma das duas, usa o registro mais
 * recente desta carteira neste aparelho.
 */
export function readReferenceLedgerForWallet(wallet: string, userId?: string | null): ReferenceLedger | null {
  const owners = [userId ? `${userId}:${wallet}` : null, wallet].filter(Boolean) as string[];
  for (const owner of owners) {
    const ledger = readReferenceLedger(owner);
    if (ledger) return ledger;
  }
  try {
    let best: ReferenceLedger | null = null;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(PREFIX) || !key.endsWith(`:${wallet}`)) continue;
      const ledger = readReferenceLedger(key.slice(PREFIX.length));
      if (ledger && (!best || Date.parse(ledger.startedAt) > Date.parse(best.startedAt))) best = ledger;
    }
    return best;
  } catch { return null; }
}
export function writeReferenceLedger(owner: string, ledger: ReferenceLedger) {
  try { localStorage.setItem(PREFIX + owner, JSON.stringify(ledger)); } catch { /* local-only UI fallback */ }
}

/** Carry BRL cost through confirmed internal swaps; never reprice past trades at today's FX. */
export function applyReferenceSwaps(ledger: ReferenceLedger, swaps: ReferenceSwap[]): ReferenceLedger {
  const next: ReferenceLedger = { ...ledger, lots: structuredClone(ledger.lots), processed: [...ledger.processed] };
  for (const swap of [...swaps].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    if (next.processed.includes(swap.signature) || Date.parse(swap.at) < Date.parse(ledger.startedAt)) continue;
    const source = next.lots[swap.fromId];
    if (!source || !positive(swap.fromAmount) || !positive(swap.toAmount) || swap.fromId === swap.toId) continue;
    // A gap in external funding makes this historical cost unknowable.
    if (swap.fromAmount > source.amount + 1e-8) continue;
    const spent = Math.min(swap.fromAmount, source.amount);
    const carried = source.costBrl * spent / source.amount;
    const target = next.lots[swap.toId];
    next.lots[swap.toId] = {
      amount: (target?.amount ?? 0) + swap.toAmount,
      costBrl: (target?.costBrl ?? 0) + carried,
      observedAt: target?.observedAt ?? source.observedAt,
      reference: source.reference || (target?.reference ?? false),
    };
    if (source.amount - spent > 1e-8) {
      source.amount -= spent;
      source.costBrl -= carried;
    } else delete next.lots[swap.fromId];
    next.processed.push(swap.signature);
  }
  return next;
}

/** Unknown acquisitions are explicitly observed references, not historical purchase prices. */
export function reconcileReferencePnl(holdings: ReferenceHolding[], previous: ReferenceLedger | null, at: string): {
  pnl: PortfolioPnl;
  ledger: ReferenceLedger;
  usesReference: boolean;
} {
  const ledger: ReferenceLedger = previous
    ? { ...previous, lots: structuredClone(previous.lots), processed: [...previous.processed] }
    : { startedAt: at, lots: {}, processed: [] };
  let usesReference = false;
  const items = holdings.map(h => {
    let lot = ledger.lots[h.id];
    if (!positive(h.amount)) return { ...h, costBrl: null };
    if (positive(h.costBrl)) {
      lot = { amount: h.amount, costBrl: h.costBrl, observedAt: lot?.observedAt ?? at, reference: false };
    } else if (positive(h.currentBrl)) {
      if (!lot) lot = { amount: h.amount, costBrl: h.currentBrl, observedAt: at, reference: true };
      else if (h.amount < lot.amount) {
        lot.costBrl *= h.amount / lot.amount;
        lot.amount = h.amount;
      } else if (h.amount > lot.amount) {
        // Untracked incoming units start at their first observed BRL value.
        lot.costBrl += (h.amount - lot.amount) * h.currentBrl / h.amount;
        lot.amount = h.amount;
        lot.reference = true;
      }
    }
    if (lot) ledger.lots[h.id] = lot;
    usesReference ||= Boolean(lot?.reference);
    return { ...h, costBrl: lot?.costBrl ?? null };
  });
  const active = new Set(holdings.map(h => h.id));
  for (const id of Object.keys(ledger.lots)) if (!active.has(id)) delete ledger.lots[id];
  return { pnl: calculatePortfolioPnl(items), ledger, usesReference };
}