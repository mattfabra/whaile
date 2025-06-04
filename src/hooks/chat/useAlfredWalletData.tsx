
import { useWallet } from "@/contexts/WalletContext";
import { getWalletSummary } from "@/services/ai/walletIntegration";
import { useMemo, useEffect, useState } from "react";

/**
 * Creates a fingerprint of wallet assets to detect any changes
 */
function createWalletFingerprint(assets: any[], balance: number) {
  // MELHORADO: Incluir o balance no fingerprint para detectar mudanças
  const assetFingerprint = assets
    .map(asset => `${asset.symbol}:${asset.amount}:${asset.value}`)
    .sort()
    .join('|');
  
  return `balance:${balance}|${assetFingerprint}`;
}

/**
 * Hook personalizado para fornecer dados da carteira formatados para o Alfred
 */
export function useAlfredWalletData() {
  const wallet = useWallet();
  const [lastRefresh, setLastRefresh] = useState(Date.now());
  
  // CORRIGIDO: Create comprehensive dependency array including balance
  const walletFingerprint = useMemo(() => {
    return createWalletFingerprint(wallet.assets, wallet.balance);
  }, [wallet.assets, wallet.balance]);
  
  const walletSummary = useMemo(() => {
    console.log("🧠 Alfred: Recalculating wallet summary...");
    console.log("📊 Current assets:", wallet.assets.map(a => `${a.symbol}: ${a.amount}`));
    console.log("💰 Current effective balance:", wallet.balance);
    
    const summary = getWalletSummary(wallet);
    
    console.log("✅ Alfred wallet summary updated:", {
      totalBalance: summary.totalBalance,
      totalAssets: summary.totalAssets,
      hasBalance: summary.hasBalance,
      assets: summary.assets.map(a => `${a.symbol}: ${a.amount}`)
    });
    
    return summary;
  }, [
    wallet.balance, // CRÍTICO: Incluir balance como dependência principal
    walletFingerprint, // Use fingerprint que agora inclui balance
    wallet.stakingPositions.length,
    wallet.lendingPositions.length,
    lastRefresh // Force refresh trigger
  ]);
  
  // MELHORADO: Listen for more types of wallet updates
  useEffect(() => {
    const handleAlfredWalletUpdate = (event?: CustomEvent) => {
      console.log("🔄 Alfred: Forcing wallet data refresh due to transaction", event?.detail);
      setLastRefresh(Date.now());
    };
    
    const handlePortfolioUpdate = (event: CustomEvent) => {
      console.log("📈 Alfred: Portfolio updated, refreshing wallet data", event.detail);
      setLastRefresh(Date.now());
    };
    
    const handleBalanceUpdate = (event: CustomEvent) => {
      console.log("💰 Alfred: Balance updated, refreshing data", event.detail);
      setLastRefresh(Date.now());
    };
    
    // Listen for multiple types of updates
    window.addEventListener('alfred-wallet-updated', handleAlfredWalletUpdate as EventListener);
    window.addEventListener('portfolio-updated', handlePortfolioUpdate as EventListener);
    window.addEventListener('dex-balance-updated', handleBalanceUpdate as EventListener);
    
    // Também escutar mudanças diretas no balance
    const balanceChangeInterval = setInterval(() => {
      // Force refresh periodicamente para garantir sincronização
      setLastRefresh(Date.now());
    }, 30000); // A cada 30 segundos
    
    return () => {
      window.removeEventListener('alfred-wallet-updated', handleAlfredWalletUpdate as EventListener);
      window.removeEventListener('portfolio-updated', handlePortfolioUpdate as EventListener);
      window.removeEventListener('dex-balance-updated', handleBalanceUpdate as EventListener);
      clearInterval(balanceChangeInterval);
    };
  }, []);
  
  return {
    wallet,
    walletSummary
  };
}
