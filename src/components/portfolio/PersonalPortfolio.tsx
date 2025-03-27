
import { TrendingUp, TrendingDown, Wallet, RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";

export const PersonalPortfolio = () => {
  const { assets } = useWallet();
  const { prices, lastUpdate, refreshPrices } = useCryptoPrices();
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [previousValue, setPreviousValue] = useState(0);
  const [portfolioChange, setPortfolioChange] = useState(0);
  const [lastSignificantUpdate, setLastSignificantUpdate] = useState<Date | null>(null);

  // Calculate portfolio value based on current prices
  useEffect(() => {
    if (prices.length > 0 && assets.length > 0) {
      let currentValue = 0;
      let previousTotalValue = 0;

      assets.forEach(asset => {
        const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
        
        if (priceData) {
          currentValue += asset.amount * priceData.price;
          
          // Calculate previous value based on 24h change
          const previousPrice = priceData.price / (1 + (priceData.change24h / 100));
          previousTotalValue += asset.amount * previousPrice;
        } else {
          // Fallback to using stored value if no price data found
          currentValue += asset.value;
          previousTotalValue += asset.value;
        }
      });

      // Check if there's a significant change (>2%)
      if (previousTotalValue > 0 && Math.abs(portfolioValue - currentValue) / portfolioValue > 0.02) {
        setLastSignificantUpdate(new Date());
      }

      setPortfolioValue(currentValue);
      setPreviousValue(previousTotalValue);
      
      // Calculate percentage change
      if (previousTotalValue > 0) {
        const change = ((currentValue - previousTotalValue) / previousTotalValue) * 100;
        setPortfolioChange(change);
      }
    }
  }, [prices, assets]);

  // Manual refresh handler
  const handleRefresh = () => {
    refreshPrices();
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <div className="cursor-pointer">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold">Personal Portfolio</h2>
            <Wallet className="h-6 w-6 text-primary ml-2" />
          </div>
          
          {/* Compact list of cryptocurrencies */}
          <div className="space-y-1">
            {assets.map((asset, index) => {
              const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
              const change = priceData ? priceData.change24h : 0;
              
              return (
                <div 
                  key={index} 
                  className="relative overflow-hidden rounded-md bg-card hover:bg-accent/5 transition-colors p-1.5 border border-border"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <div>
                        <h3 className="text-xs font-medium">{asset.name}</h3>
                        <p className="text-xs text-muted-foreground">
                          {asset.amount.toFixed(4)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-xs font-medium ${change >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {change > 0 ? '+' : ''}{change.toFixed(2)}%
                      </p>
                      <div className="flex items-center justify-end">
                        {change >= 0 ? (
                          <TrendingUp className="h-3 w-3 text-success" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-destructive" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            
            {assets.length === 0 && (
              <div className="p-2 text-center text-xs text-muted-foreground">
                No assets in your portfolio
              </div>
            )}
          </div>
          
          {lastSignificantUpdate && (
            <div className="mt-2 text-xs text-right text-muted-foreground">
              Significant update at: {lastSignificantUpdate.toLocaleTimeString()}
            </div>
          )}
        </div>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex justify-between items-center">
            <span>Portfolio Analysis</span>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleRefresh}
              className="h-8 px-2"
            >
              <RefreshCw className="h-4 w-4 mr-1" />
              <span className="text-xs">Refresh</span>
            </Button>
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <div className="p-4 bg-muted rounded-lg">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm">Total Portfolio Value</span>
              <span className="font-bold">${portfolioValue.toLocaleString('en-US', {maximumFractionDigits: 2})}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">24h Change</span>
              <span className={`font-bold ${portfolioChange >= 0 ? 'text-success' : 'text-destructive'}`}>
                {portfolioChange > 0 ? '+' : ''}{portfolioChange.toFixed(2)}%
              </span>
            </div>
            {lastUpdate && (
              <div className="text-xs text-right text-muted-foreground mt-2">
                Last updated: {lastUpdate.toLocaleTimeString()}
              </div>
            )}
          </div>
          
          <div className="space-y-4">
            <h4 className="text-sm font-semibold">Portfolio Facts</h4>
            {assets.map((asset, index) => {
              const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
              const change = priceData ? priceData.change24h : 0;
              const currentValue = priceData ? asset.amount * priceData.price : asset.value;
              
              return (
                <div key={index} className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{asset.name}</span>
                    <span className="text-xs text-muted-foreground">{asset.amount.toFixed(4)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-medium">${currentValue.toLocaleString('en-US', {maximumFractionDigits: 2})}</span>
                    <span className={`text-xs ml-2 ${change >= 0 ? 'text-success' : 'text-destructive'}`}>
                      {change > 0 ? '+' : ''}{change.toFixed(2)}%
                    </span>
                  </div>
                </div>
              );
            })}
            
            {assets.length === 0 && (
              <div className="p-2 text-center text-xs text-muted-foreground">
                No assets in your portfolio
              </div>
            )}
          </div>

          <div className="text-sm text-muted-foreground space-y-2">
            <h4 className="font-semibold text-foreground">Objective Market Data</h4>
            <ul className="space-y-1">
              <li>• Asset allocation diversity: {assets.length} different cryptocurrencies</li>
              <li>• Portfolio volatility composition: {prices.filter(p => 
                assets.some(a => a.symbol.toUpperCase() === p.symbol.toUpperCase()) && 
                p.change24h > 5
              ).length} high volatility assets</li>
              <li>• 24h portfolio movement: {Math.abs(portfolioChange).toFixed(2)}% {portfolioChange >= 0 ? 'increase' : 'decrease'}</li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
