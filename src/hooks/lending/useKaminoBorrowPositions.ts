/**
 * useKaminoBorrowPositions — fonte on-chain de empréstimos tomados + colateral + health factor.
 *
 * Lê obligation da edge function `kamino-ktx`. O retorno expõe:
 *  - collateral: depósitos que podem ser usados como garantia
 *  - borrows: dívidas ativas
 *  - healthFactor: null quando não há dívida
 *  - liquidationRisk: 'safe' | 'warn' | 'danger' (baseado no HF)
 */
import { useCallback, useEffect, useState } from 'react';
import { fetchKaminoObligation, type KaminoObligation } from '@/services/solana/kaminoKtx';

export type LiquidationRisk = 'none' | 'safe' | 'warn' | 'danger';

export interface BorrowSnapshot extends KaminoObligation {
  liquidationRisk: LiquidationRisk;
}

const EMPTY: BorrowSnapshot = {
  deposits: [], borrows: [], collateralValueUsd: 0, borrowedValueUsd: 0,
  weightedLiqLtv: 0, healthFactor: null, depositedUsdc: 0, ok: false,
  liquidationRisk: 'none',
};


function riskFor(hf: number | null): LiquidationRisk {
  if (hf == null) return 'none';
  if (hf < 1.05) return 'danger';
  if (hf < 1.3) return 'warn';
  return 'safe';
}

export function useKaminoBorrowPositions(wallet: string | null | undefined) {
  const [snapshot, setSnapshot] = useState<BorrowSnapshot>(EMPTY);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!wallet) { setSnapshot(EMPTY); return; }
    setLoading(true);
    try {
      const ob = await fetchKaminoObligation(wallet);
      setSnapshot({ ...ob, liquidationRisk: riskFor(ob.healthFactor) });
    } finally {
      setLoading(false);
    }
  }, [wallet]);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    const h = () => { setTimeout(() => void refresh(), 2500); };
    window.addEventListener('portfolio-updated', h);
    return () => window.removeEventListener('portfolio-updated', h);
  }, [refresh]);

  return { snapshot, loading, refresh };
}
