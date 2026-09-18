/**
 * Optimistic portfolio cache — UI-ONLY.
 *
 * Stores the last known Portfolio Value / change / chart series per wallet so
 * that when the user navigates back to Home the big number and the chart can
 * render instantly instead of waiting for every downstream hook to refetch.
 *
 * CRITICAL: this cache is READ-ONLY for UI seeding. No operation flow
 * (swap, staking, RWA, lending, liquidity, Alfred) reads from it. All writes
 * to the chain still go through useOnchainAssets / useUnifiedWallet.
 */
const PREFIX = "portfolio:last:";
const CHART_PREFIX = "portfolio:chart:";
// 5 minutos: só para evitar o "esqueleto" ao voltar para a Home. Acima disso o
// número pode estar defasado (ex.: rendimento de staking que já cresceu), e é
// preferível recalcular do que mostrar um total velho.
const TTL_MS = 5 * 60 * 1000;

export interface CachedPortfolio {
  portfolioValue: number;
  availableValue: number;
  portfolioChange: number;
  extraPositionsUsd: number;
  savedAt: number;
}

export interface CachedChartPoint {
  name: string;
  timestamp: number;
  value: number;
}

export interface CachedChart {
  period: number;
  points: CachedChartPoint[];
  savedAt: number;
}

const storage = (): Storage | null => {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
};

export function readPortfolioCache(wallet: string | null | undefined): CachedPortfolio | null {
  if (!wallet) return null;
  const s = storage();
  if (!s) return null;
  try {
    const raw = s.getItem(PREFIX + wallet);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPortfolio;
    if (!parsed || typeof parsed.portfolioValue !== "number") return null;
    if (Date.now() - parsed.savedAt > TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writePortfolioCache(wallet: string | null | undefined, value: CachedPortfolio) {
  if (!wallet) return;
  const s = storage();
  if (!s) return;
  try {
    s.setItem(PREFIX + wallet, JSON.stringify(value));
  } catch {
    /* ignore quota */
  }
}

export function clearPortfolioCache(wallet?: string | null) {
  const s = storage();
  if (!s) return;
  try {
    if (wallet) {
      s.removeItem(PREFIX + wallet);
      s.removeItem(CHART_PREFIX + wallet);
      return;
    }
    // wipe all
    const keys: string[] = [];
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i);
      if (k && (k.startsWith(PREFIX) || k.startsWith(CHART_PREFIX))) keys.push(k);
    }
    keys.forEach((k) => s.removeItem(k));
  } catch {
    /* ignore */
  }
}

export function readChartCache(
  wallet: string | null | undefined,
  period: number,
): CachedChart | null {
  if (!wallet) return null;
  const s = storage();
  if (!s) return null;
  try {
    const raw = s.getItem(CHART_PREFIX + wallet + ":" + period);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedChart;
    if (!parsed || !Array.isArray(parsed.points)) return null;
    if (Date.now() - parsed.savedAt > TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeChartCache(
  wallet: string | null | undefined,
  period: number,
  points: CachedChartPoint[],
) {
  if (!wallet) return;
  const s = storage();
  if (!s) return;
  try {
    s.setItem(
      CHART_PREFIX + wallet + ":" + period,
      JSON.stringify({ period, points, savedAt: Date.now() } as CachedChart),
    );
  } catch {
    /* ignore quota */
  }
}
