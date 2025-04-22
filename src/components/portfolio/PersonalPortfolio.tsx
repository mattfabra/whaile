
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Leaf, Award, TrendingUp, TrendingDown, RefreshCw } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { Button } from "@/components/ui/button";

// Helper for Brazilian number formatting
const formatBrazilianCurrency = (value: number): string => {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).replace('R$', '$');
};

const formatCryptoAmount = (amount: number, symbol: string): string => {
  if (amount === 0) return "0";
  
  const isFiat = ['USD', 'EUR', 'GBP', 'JPY', 'USDT', 'USDC', 'DAI'].includes(symbol.toUpperCase());
  
  if (isFiat) {
    return amount.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  } else {
    const formattedAmount = amount.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 8
    });
    
    return formattedAmount;
  }
};

export const PersonalPortfolio: React.FC = () => {
  const { assets, setAssets } = useWallet();
  const { prices, refreshPrices } = useCryptoPrices();
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [userImpact, setUserImpact] = useState({
    co2Neutralized: 1.2, // kg
    treesContribution: 0.05,
    energyContribution: 3.5, // kWh
    hasEcoMode: false,
    rank: 246,
    totalUsers: 1240
  });

  // Using a smaller dust threshold to better handle cleanup
  const DUST_THRESHOLD = 0.0000001;
  const positiveBalanceAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
  
  // Check for and remove dust assets from the wallet state
  useEffect(() => {
    const dustAssets = assets.filter(asset => asset.amount > 0 && asset.amount <= DUST_THRESHOLD);
    if (dustAssets.length > 0) {
      console.log("Cleaning up dust assets:", dustAssets.map(a => a.symbol));
      const cleanedAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD || asset.amount === 0);
      setAssets(cleanedAssets);
    }
  }, [assets, setAssets, refreshTrigger]);

  // Simulate fetching user data
  useEffect(() => {
    // This would be an API call in a real app
    const simulatedDelay = setTimeout(() => {
      // Check if eco mode was enabled in localStorage
      const savedData = localStorage.getItem('whAileUserData');
      if (savedData) {
        const userData = JSON.parse(savedData);
        if (userData.ecoMode) {
          setUserImpact(prev => ({
            ...prev,
            hasEcoMode: true,
            co2Neutralized: prev.co2Neutralized * 1.5,
            treesContribution: prev.treesContribution * 1.5,
            energyContribution: prev.energyContribution * 1.5,
            rank: Math.max(prev.rank - 50, 1)
          }));
        }
      }
    }, 500);
    
    return () => clearTimeout(simulatedDelay);
  }, []);

  // Format number to show with Brazilian formatting
  const formatNumber = (num: number): string => {
    return num.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };

  // Handler to force refresh portfolio
  const handleRefreshPortfolio = () => {
    console.log("Manually refreshing portfolio display");
    
    // Force clear portfolio chart cache
    localStorage.removeItem('portfolio_chart_data');
    localStorage.removeItem('portfolio_chart_timestamp');
    localStorage.removeItem('portfolio_transaction_digest');
    
    // Refresh crypto prices
    refreshPrices();
    
    // Trigger refresh
    setRefreshTrigger(prev => prev + 1);
    
    // Force an immediate cleanup of dust assets
    const cleanedAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD);
    if (cleanedAssets.length !== assets.length) {
      console.log("Filtered out dust assets:", 
        assets.filter(asset => asset.amount <= DUST_THRESHOLD).map(a => a.symbol));
      setAssets(cleanedAssets);
    }
    
    // Dispatch refresh event
    const refreshEvent = new CustomEvent('portfolio-updated', { 
      detail: { timestamp: Date.now() } 
    });
    window.dispatchEvent(refreshEvent);
  };

  return (
    <Card className="bg-card shadow-md border-green-800/20">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center">
            Personal Portfolio
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleRefreshPortfolio}
              className="h-7 px-2"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              <span className="text-xs">Refresh</span>
            </Button>
            {userImpact.hasEcoMode && (
              <Badge className="bg-green-500/20 text-green-400 hover:bg-green-500/30">
                <Leaf className="h-3 w-3 mr-1" /> WhAiLe Verde
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {positiveBalanceAssets.length > 0 ? (
            positiveBalanceAssets.map((asset, index) => {
              const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
              const change = priceData ? priceData.change24h || 0 : 0;
              const currentPrice = priceData ? priceData.price : 0;
              
              // Calculate correct current value based on amount and price
              // For USDT and stablecoins, use 1:1 value
              const currentValue = asset.symbol.toUpperCase() === "USDT" 
                ? asset.amount  // USDT is always 1:1
                : currentPrice * asset.amount;
              
              return (
                <div 
                  key={index} 
                  className="flex items-center justify-between p-3 bg-card/50 rounded-lg border border-border hover:bg-accent/5 transition-colors"
                  data-crypto-symbol={asset.symbol}
                  data-crypto-amount={asset.amount}
                  data-crypto-value={currentValue}
                  data-crypto-price={currentPrice}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col">
                      <span className="font-medium">{asset.name}</span>
                      <span className="text-sm text-muted-foreground">
                        {formatCryptoAmount(asset.amount, asset.symbol)} {asset.symbol}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">
                      {formatBrazilianCurrency(currentValue)}
                    </div>
                    <div className={`text-sm flex items-center justify-end gap-1 ${change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {change > 0 ? '+' : ''}{change.toFixed(2)}%
                      {change >= 0 ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center text-muted-foreground py-4">
              No assets in your portfolio
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
