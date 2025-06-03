
import { useWallet } from "@/contexts/WalletContext";
import { getWalletSummary } from "@/services/ai/walletIntegration";
import { useMemo } from "react";

/**
 * Hook personalizado para fornecer dados da carteira formatados para o Alfred
 */
export function useAlfredWalletData() {
  const wallet = useWallet();
  
  const walletSummary = useMemo(() => {
    return getWalletSummary(wallet);
  }, [
    wallet.balance,
    wallet.assets.length,
    wallet.stakingPositions.length,
    wallet.lendingPositions.length,
    // Recalcular quando os valores dos assets mudarem
    wallet.assets.reduce((sum, asset) => sum + asset.value, 0)
  ]);
  
  return {
    wallet,
    walletSummary
  };
}
