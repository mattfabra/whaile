import { useState, useEffect } from 'react';
import { lpTokenService, LPTokenBalance } from '@/services/dex/lpTokenService';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';

export const useLPTokens = () => {
  const { address } = useUnifiedWallet();
  const [balances, setBalances] = useState<LPTokenBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadBalances = async () => {
    if (!address) {
      setBalances([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await lpTokenService.getAllLPTokenBalances(address);
      setBalances(data);
    } catch (err) {
      console.error('Error loading LP balances:', err);
      setError('Failed to load LP token balances');
    } finally {
      setLoading(false);
    }
  };

  const getLPBalance = async (poolId: string): Promise<string> => {
    if (!address) return '0';
    return await lpTokenService.getLPTokenBalance(poolId, address);
  };

  const getPoolShare = async (poolId: string, lpBalance: string): Promise<number> => {
    return await lpTokenService.getPoolShare(poolId, lpBalance);
  };

  const getUnderlyingAmounts = async (poolId: string, lpBalance: string) => {
    return await lpTokenService.getUnderlyingTokenAmounts(poolId, lpBalance);
  };

  useEffect(() => {
    loadBalances();
  }, [address]);

  return {
    balances,
    loading,
    error,
    loadBalances,
    getLPBalance,
    getPoolShare,
    getUnderlyingAmounts
  };
};
