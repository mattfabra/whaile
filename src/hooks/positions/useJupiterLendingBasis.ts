import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { getSolanaConnection } from '@/services/solana/rpc';
import type { EarnPosition } from '@/services/solana/jupiterEarn';
import { JUPITER_PRODUCT, readJupiterBasis, unavailableBasis } from '../../../supabase/functions/_shared/alfred/jupiterLendingBasis';

/** Existing confirmed history persists amounts/dates; RPC verifies the actual deltas. */
export function useJupiterLendingBasis(wallet: string | null | undefined, position: EarnPosition | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['jupiter-lending-basis', user?.id, wallet, position?.shares, position?.assets],
    enabled: Boolean(user?.id && wallet && position && BigInt(position.shares) > 0n),
    staleTime: 60_000,
    queryFn: async () => {
      if (!user?.id || !wallet || !position) return unavailableBasis();
      return readJupiterBasis(wallet, position.shares, position.assets, async offset => {
        const { data, error } = await supabase.from('transactions').select('tx_hash').eq('user_id', user.id).eq('status', 'confirmed')
          .contains('metadata', { wallet_address: wallet, productKey: JUPITER_PRODUCT })
          .order('created_at').order('id').range(offset, offset + 99);
        return error ? null : data;
      }, signatures => getSolanaConnection().getParsedTransactions(signatures, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 }));
    },
  });
}