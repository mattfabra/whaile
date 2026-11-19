import { SOLANA_KNOWN_TOKENS } from '@/config/knownTokens';
import { XSTOCKS } from '@/config/xstocks';
import type { UserAssetsSnapshot } from './alfredService';
import type { AnalyticsHolding, AssetClass } from './portfolioAnalytics';

const identity = new Map(SOLANA_KNOWN_TOKENS.map(t => [t.address, t]));
const stocks = new Map(XSTOCKS.map(t => [t.mint, t.symbol]));
const lst: Record<string, 'classic' | 'premium'> = {
  bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1: 'classic',
  J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn: 'premium',
};
const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;
/** Reuse existing snapshot valuations; exclude wallet receipts already represented as positions. */
export function analyticsHoldings(snapshot: UserAssetsSnapshot, price: (symbol: string) => number): AnalyticsHolding[] {
  const p = snapshot.positions ?? {};
  const out: AnalyticsHolding[] = [];
  const native = 'native:SOL';
  if (snapshot.solBalance > 0) out.push({ id: native, symbol: 'SOL', assetClass: 'crypto', valueUsd: positive(price('SOL')) ? snapshot.solBalance * price('SOL') : null });
  const representedRwa = new Set((p.rwa ?? []).map(r => r.productKey));
  for (const t of snapshot.tokens) {
    if (!positive(t.amount)) continue;
    const known = identity.get(t.mint);
    const symbol = stocks.get(t.mint) ?? known?.symbol ?? t.symbol ?? t.mint;
    const stakingType = lst[t.mint];
    const represented = stakingType ? p.staking?.some(s => s.type === stakingType && positive(s.tokenBalance))
      : symbol === 'USDY' ? representedRwa.has('ondo-dr')
      : symbol === 'syrupUSDC' ? representedRwa.has('maple')
      : symbol === 'PAXG' ? representedRwa.has('gold')
      : false;
    if (represented) continue;
    // Only canonical stablecoin identities qualify as idle cash.
    const assetClass: AssetClass = known && ['USDC', 'USDT'].includes(known.symbol) ? 'stables'
      : stakingType || known?.isInvestmentToken && !['USDY', 'PAXG'].includes(symbol) ? 'yield'
      : stocks.has(t.mint) || ['USDY', 'PAXG'].includes(known?.symbol ?? '') ? 'rwa' : 'crypto';
    const px = price(symbol);
    out.push({ id: symbol === 'SOL' && known ? native : t.mint, symbol, assetClass, valueUsd: positive(px) ? t.amount * px : null });
  }
  for (const s of p.staking ?? []) out.push({ id: `staking:${s.type}`, symbol: s.type === 'premium' ? 'jitoSOL' : 'bSOL', assetClass: 'yield', valueUsd: positive(s.valueUsd) ? s.valueUsd : null });
  for (const r of p.rwa ?? []) out.push({ id: `rwa:${r.productKey ?? r.asset}`, symbol: r.productKey === 'ondo-dr' ? 'USDY' : r.productKey === 'gold' ? 'PAXG' : r.asset, assetClass: ['ondo-dr', 'gold'].includes(r.productKey ?? '') ? 'rwa' : 'yield', valueUsd: positive(r.currentValueUsd) ? r.currentValueUsd : null });
  for (const l of p.lending ?? []) out.push({ id: `lending:${l.token}`, symbol: `${l.token} em rendimento`, assetClass: 'yield', valueUsd: positive(l.valueUsd) ? l.valueUsd : null });
  for (const l of p.liquidity ?? []) out.push({ id: `liquidity:${l.pool}`, symbol: `Liquidez ${l.pool}`, assetClass: 'yield', valueUsd: positive(l.valueUsd) ? l.valueUsd : null });
  for (const f of p.farming ?? []) out.push({ id: `farming:${f.pool}`, symbol: f.pool, assetClass: 'yield', valueUsd: positive(f.valueUsd) ? f.valueUsd : null });
  return out;
}