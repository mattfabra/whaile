/** Read-only, verified cash-flow reconstruction. Never used by transaction builders. */
export const JUPITER_PRODUCT = 'jupiter-earn-usdc-main';
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const RECEIPT = '9BEcn9aPEmhSPbPQeFGjidRiEKki46fVQDyPpSQXPA2D';
interface TokenBalance { owner?: string; mint: string; uiTokenAmount: { amount: string; decimals: number } }
export interface BasisTransaction {
  blockTime?: number | null;
  slot: number;
  meta: { err: unknown; preTokenBalances?: TokenBalance[] | null; postTokenBalances?: TokenBalance[] | null } | null;
}
export interface LendingBasis { principal: number | null; firstDepositAt: string | null; daysActive: number | null; earningsAmount: number | null }
export const unavailableBasis = (): LendingBasis => ({ principal: null, firstDepositAt: null, daysActive: null, earningsAmount: null });

export function reconstructJupiterBasis(wallet: string, shares: string, assets: string, transactions: Array<BasisTransaction | null>, now = Date.now()): LendingBasis {
  if (!/^\d+$/.test(shares) || !/^\d+$/.test(assets) || !transactions.length || transactions.some(t => !t || !t.meta || t.meta.err || !t.blockTime)) return unavailableBasis();
  const balance = (rows: TokenBalance[] | null | undefined, mint: string) => (rows ?? []).filter(t => t.owner === wallet && t.mint === mint).reduce((sum, t) => {
    if (t.uiTokenAmount.decimals !== 6 || !/^\d+$/.test(t.uiTokenAmount.amount)) throw new Error('Invalid units');
    return sum + BigInt(t.uiTokenAmount.amount);
  }, 0n);
  let tracked = 0n;
  let principalUnits = 0;
  let firstAt: number | null = null;
  try {
    const ordered = transactions.filter((t): t is BasisTransaction => t !== null).sort((a, b) => a.slot - b.slot);
    for (const tx of ordered) {
      const before = balance(tx.meta?.preTokenBalances, RECEIPT);
      const after = balance(tx.meta?.postTokenBalances, RECEIPT);
      // Discontinuity proves missing activity (external receipts, older deposits).
      if (before !== tracked) return unavailableBasis();
      const delta = after - before;
      const cash = balance(tx.meta?.postTokenBalances, USDC) - balance(tx.meta?.preTokenBalances, USDC);
      if (delta > 0n && cash < 0n) {
        principalUnits += Number(-cash);
        if (firstAt === null) firstAt = tx.blockTime ?? null;
      } else if (delta < 0n && cash > 0n && tracked > 0n) {
        principalUnits *= Number(after) / Number(tracked);
      } else return unavailableBasis();
      tracked = after;
      if (tracked === 0n) { principalUnits = 0; firstAt = null; }
    }
    if (tracked !== BigInt(shares) || tracked <= 0n || firstAt === null || firstAt * 1000 > now) return unavailableBasis();
    const principal = principalUnits / 1e6;
    const current = Number(assets) / 1e6;
    if (!Number.isFinite(principal) || !Number.isFinite(current)) return unavailableBasis();
    return { principal, earningsAmount: current - principal, firstDepositAt: new Date(firstAt * 1000).toISOString(), daysActive: Math.floor((now - firstAt * 1000) / 86400000) };
  } catch { return unavailableBasis(); }
}

/** Paginate confirmed, persisted signatures; one failure makes the basis unknown. */
export async function readJupiterBasis(
  wallet: string, shares: string, assets: string,
  page: (offset: number) => Promise<Array<{ tx_hash: string | null }> | null>,
  read: (signatures: string[]) => Promise<Array<BasisTransaction | null>>,
): Promise<LendingBasis> {
  try {
    const signatures = new Set<string>();
    for (let offset = 0; offset < 10000; offset += 100) {
      const rows = await page(offset);
      if (!rows || rows.some(r => !r.tx_hash)) return unavailableBasis();
      for (const row of rows) if (row.tx_hash) signatures.add(row.tx_hash);
      if (rows.length < 100) {
        const transactions: Array<BasisTransaction | null> = [];
        const list = [...signatures];
        for (let i = 0; i < list.length; i += 20) transactions.push(...await read(list.slice(i, i + 20)));
        return reconstructJupiterBasis(wallet, shares, assets, transactions);
      }
    }
  } catch { /* Network or history failure does not imply zero profit. */ }
  return unavailableBasis();
}