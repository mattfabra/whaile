export interface PnlAsset {
  id: string;
  symbol: string;
  currentBrl: number | null;
  costBrl: number | null;
  pnlBrl: number | null;
  pnlPct: number | null;
}
export interface PortfolioPnl {
  usesReference?: boolean;
  referenceAt?: string;
  scope: 'unrealized';
  complete: boolean;
  totalBrl: number | null;
  totalPct: number | null;
  assets: PnlAsset[];
}
export function calculatePortfolioPnl(items: Array<{ id: string; symbol: string; currentBrl?: number | null; costBrl?: number | null }>): PortfolioPnl {
  const assets = items.map(item => {
    const currentBrl = typeof item.currentBrl === 'number' && Number.isFinite(item.currentBrl) && item.currentBrl >= 0 ? item.currentBrl : null;
    const costBrl = typeof item.costBrl === 'number' && Number.isFinite(item.costBrl) && item.costBrl > 0 ? item.costBrl : null;
    const pnlBrl = currentBrl !== null && costBrl !== null ? currentBrl - costBrl : null;
    return { ...item, currentBrl, costBrl, pnlBrl, pnlPct: pnlBrl !== null && costBrl !== null ? pnlBrl / costBrl * 100 : null };
  });
  const complete = assets.length > 0 && assets.every(a => a.pnlBrl !== null);
  const cost = assets.reduce((sum, a) => sum + (a.costBrl ?? 0), 0);
  const totalBrl = complete ? assets.reduce((sum, a) => sum + (a.pnlBrl ?? 0), 0) : null;
  return { scope: 'unrealized', complete, totalBrl, totalPct: totalBrl !== null && cost > 0 ? totalBrl / cost * 100 : null, assets };
}

// Read-only UI mirror of the canonical snapshot; no additional position readers.
let current: { wallet: string; pnl: PortfolioPnl } | null = null;
const listeners = new Set<() => void>();
export function publishPortfolioPnl(wallet: string, pnl: PortfolioPnl) {
  if (current?.wallet === wallet && JSON.stringify(current.pnl) === JSON.stringify(pnl)) return;
  current = { wallet, pnl };
  listeners.forEach(listener => listener());
}
export const subscribePortfolioPnl = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const readPortfolioPnl = (wallet: string | null | undefined) => current?.wallet === wallet ? current.pnl : null;