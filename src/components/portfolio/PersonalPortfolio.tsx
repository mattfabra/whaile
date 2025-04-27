
import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { AssetList } from "./assets/AssetList";
import { usePortfolioEvents } from "./hooks/usePortfolioEvents";
import { useUserImpact } from "./hooks/useUserImpact";
import { PortfolioHeader } from "./PortfolioHeader";
import { DUST_THRESHOLD } from "@/constants/wallet";

export const PersonalPortfolio: React.FC = () => {
  const { assets, setAssets } = useWallet();
  const { prices, refreshPrices } = useCryptoPrices();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [forceRender, setForceRender] = useState(0);
  const userImpact = useUserImpact();
  
  // Filter assets with positive balances on every refresh trigger change
  const positiveBalanceAssets = React.useMemo(() => {
    const validAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
    console.log("Filtered portfolio assets:", validAssets);
    return validAssets;
  }, [assets, refreshTrigger, forceRender]);

  usePortfolioEvents(
    assets,
    setAssets,
    refreshPrices,
    forceRender,
    setForceRender,
    setRefreshTrigger
  );

  // Manual refresh handler
  const handleRefreshPortfolio = () => {
    console.log("Manually refreshing portfolio display");
    
    localStorage.removeItem('portfolio_chart_data');
    localStorage.removeItem('portfolio_chart_timestamp');
    localStorage.removeItem('portfolio_transaction_digest');
    
    setRefreshTrigger(prev => prev + 1);
    
    const cleanedAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
    if (cleanedAssets.length !== assets.length) {
      setAssets(cleanedAssets);
    }
    
    const refreshEvent = new CustomEvent('portfolio-updated', { 
      detail: { timestamp: Date.now(), source: 'manual-refresh' } 
    });
    window.dispatchEvent(refreshEvent);
  };

  return (
    <Card className="bg-card shadow-md border-green-800/20">
      <PortfolioHeader 
        onRefresh={handleRefreshPortfolio}
        hasEcoMode={userImpact.hasEcoMode}
      />
      <CardContent>
        <AssetList assets={positiveBalanceAssets} prices={prices} />
      </CardContent>
    </Card>
  );
};
