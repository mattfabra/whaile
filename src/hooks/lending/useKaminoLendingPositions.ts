/**
 * useKaminoLendingPositions — fonte on-chain das posições de lending Kamino.
 *
 * Lê obligation da edge function `kamino-ktx`, retorna lista por token
 * (USDC, USDT, SOL) com saldo on-chain. Usado tanto pelos cards do
 * KaminoLendingTab quanto pelo grid "Meus Empréstimos".
 */
import { useCallback, useEffect, useState } from 'react';
import { fetchKaminoObligation, type KaminoDepositRow } from '@/services/solana/kaminoKtx';

export function useKaminoLendingPositions(wallet: string | null | undefined) {
  const [positions, setPositions] = useState<KaminoDepositRow[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!wallet) { setPositions([]); return; }
    setLoading(true);
    try {
      const obligation = await fetchKaminoObligation(wallet);
      setPositions(obligation.deposits.filter((d) => d.amount > 0));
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

  return { positions, loading, refresh };
}
