
import { useWallet } from "@/contexts/WalletContext";
import { getWalletSummary } from "@/services/ai/walletIntegration";
import { useMemo, useEffect, useState } from "react";

/**
 * Creates a fingerprint of wallet assets to detect any changes
 */
function createWalletFingerprint(assets: any[]) {
  return assets
    .map(asset => `${asset.symbol}:${asset.amount}:${asset.value}`)
    .sort()
    .join('|');
}

/**
 * Hook personalizado para fornecer dados da carteira formatados para o Alfred
 */
export function useAlfredWalletData() {
  const wallet = useWallet();
  const [lastRefresh, setLastRefresh] = useState(Date.now());
  
  // Create comprehensive dependency array for wallet changes
  const walletFingerprint = useMemo(() => {
    return createWalletFingerprint(wallet.assets);
  }, [wallet.assets]);
  
  const walletSummary = useMemo(() => {
    console.log("🧠 Alfred: Recalculating wallet summary...");
    console.log("📊 Current assets:", wallet.assets.map(a => `${a.symbol}: ${a.amount}`));
    console.log("💰 Current balance:", wallet.balance);
    
    const summary = getWalletSummary(wallet);
    
    console.log("✅ Alfred wallet summary updated:", {
      totalBalance: summary.totalBalance,
      totalAssets: summary.totalAssets,
      hasBalance: summary.hasBalance,
      assets: summary.assets.map(a => `${a.symbol}: ${a.amount}`)
    });
    
    return summary;
  }, [
    wallet.balance,
    walletFingerprint, // Use fingerprint instead of length
    wallet.stakingPositions.length,
    wallet.lendingPositions.length,
    lastRefresh // Force refresh trigger
  ]);
  
  // Listen for Alfred-specific wallet updates
  useEffect(() => {
    const handleAlfredWalletUpdate = () => {
      console.log("🔄 Alfred: Forcing wallet data refresh due to transaction");
      setLastRefresh(Date.now());
    };
    
    const handlePortfolioUpdate = (event: CustomEvent) => {
      console.log("📈 Alfred: Portfolio updated, refreshing wallet data", event.detail);
      setLastRefresh(Date.now());
    };
    
    // Listen for multiple types of updates
    window.addEventListener('alfred-wallet-updated', handleAlfredWalletUpdate);
    window.addEventListener('portfolio-updated', handlePortfolioUpdate as EventListener);
    window.addEventListener('dex-balance-updated', handleAlfredWalletUpdate);
    
    return () => {
      window.removeEventListener('alfred-wallet-updated', handleAlfredWalletUpdate);
      window.removeEventListener('portfolio-updated', handlePortfolioUpdate as EventListener);
      window.removeEventListener('dex-balance-updated', handleAlfredWalletUpdate);
    };
  }, []);
  
  return {
    wallet,
    walletSummary
  };
}
