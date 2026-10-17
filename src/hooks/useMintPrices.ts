import { useEffect, useSyncExternalStore } from 'react';
import { ensureMintPrices, getMintPrice, getMintPriceVersion, subscribeMintPrices } from '@/services/solana/mintPriceCache';

/** Opt-in display-only pricing; unrelated chat and DeFi hooks remain unchanged. */
export function useMintPrices(mints: string[]) {
  const key = [...new Set(mints)].sort().join(',');
  const version = useSyncExternalStore(subscribeMintPrices, getMintPriceVersion);
  useEffect(() => {
    if (!key) return;
    const ids = key.split(',');
    void ensureMintPrices(ids);
    const timer = window.setInterval(() => {
      if (!document.hidden) void ensureMintPrices(ids);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [key]);
  return { getPriceByMint: getMintPrice, version };
}