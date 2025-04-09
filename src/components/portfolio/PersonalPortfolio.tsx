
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
import { calculatePortfolioValue } from "@/services/crypto/portfolioService";

const formatCryptoAmount = (amount: number, symbol: string): string => {
  if (amount === 0) return "0";
  
  const isFiat = ['USD', 'EUR', 'GBP', 'JPY', 'USDT', 'USDC', 'DAI'].includes(symbol.toUpperCase());
  
  if (isFiat) {
    return amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  } else {
    const formattedAmount = amount.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 8
    });
    
    return formattedAmount;
  }
};

export const PersonalPortfolio = () => {
  const { assets } = useWallet();
  const { prices, lastUpdate, refreshPrices } = useCryptoPrices();
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [previousValue, setPreviousValue] = useState(0);
  const [portfolioChange, setPortfolioChange] = useState(0);
  const [lastSignificantUpdate, setLastSignificantUpdate] = useState<Date | null>(null);

  // Filter assets to only include those with positive balances
  const positiveBalanceAssets = assets.filter(asset => asset.amount > 0);

  useEffect(() => {
    if (prices.length > 0 && positiveBalanceAssets.length > 0) {
      const { currentValue, previousValue, percentChange } = calculatePortfolioValue(positiveBalanceAssets, prices);

      if (previousValue > 0 && Math.abs(portfolioValue - currentValue) / portfolioValue > 0.02) {
        setLastSignificantUpdate(new Date());
      }

      setPortfolioValue(currentValue);
      setPreviousValue(previousValue);
      setPortfolioChange(percentChange);
    } else if (positiveBalanceAssets.length === 0) {
      // Reset portfolio values if there are no assets
      setPortfolioValue(0);
      setPreviousValue(0);
      setPortfolioChange(0);
    }
  }, [prices, positiveBalanceAssets, portfolioValue]);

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
          
          <div className="space-y-1">
            {positiveBalanceAssets.map((asset, index) => {
              const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
              const change = priceData ? priceData.change24h || 0 : 0;
              const currentPrice = priceData ? priceData.price : 0;
              const displayAmount = asset.amount;
              const currentValue = currentPrice * displayAmount;
              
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
                          {formatCryptoAmount(displayAmount, asset.symbol)} ({asset.symbol})
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-medium">
                        ${currentValue.toLocaleString('en-US', {maximumFractionDigits: 2})}
                      </p>
                      <p className={`text-xs ${change >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {change > 0 ? '+' : ''}{change.toFixed(2)}%
                        {change >= 0 ? (
                          <TrendingUp className="h-3 w-3 text-success inline ml-1" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-destructive inline ml-1" />
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
            
            {positiveBalanceAssets.length === 0 && (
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
            <h4 className="text-sm font-semibold">Portfolio Assets</h4>
            {positiveBalanceAssets.map((asset, index) => {
              const priceData = prices.find(p => p.symbol.toUpperCase() === asset.symbol.toUpperCase());
              const change = priceData ? priceData.change24h || 0 : 0;
              const currentPrice = priceData ? priceData.price : 0;
              const currentValue = currentPrice * asset.amount;
              
              return (
                <div key={index} className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{asset.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {formatCryptoAmount(asset.amount, asset.symbol)} {asset.symbol}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">${currentValue.toLocaleString('en-US', {maximumFractionDigits: 2})}</div>
                    <div className="flex items-center justify-end">
                      <span className={`text-xs ${change >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {change > 0 ? '+' : ''}{change.toFixed(2)}%
                      </span>
                      {currentPrice > 0 && (
                        <span className="text-xs ml-2 text-muted-foreground">
                          (${currentPrice.toLocaleString('en-US', {maximumFractionDigits: 2})})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            
            {positiveBalanceAssets.length === 0 && (
              <div className="p-2 text-center text-xs text-muted-foreground">
                No assets in your portfolio
              </div>
            )}
          </div>

          <div className="text-sm text-muted-foreground space-y-2">
            <h4 className="font-semibold text-foreground">Portfolio Statistics</h4>
            <ul className="space-y-1">
              <li>• Asset diversity: {positiveBalanceAssets.length} different cryptocurrencies</li>
              <li>• High volatility assets: {prices.filter(p => 
                positiveBalanceAssets.some(a => a.symbol.toUpperCase() === p.symbol.toUpperCase()) && 
                (p.change24h || 0) > 5
              ).length}</li>
              <li>• 24h portfolio movement: {Math.abs(portfolioChange).toFixed(2)}% {portfolioChange >= 0 ? 'increase' : 'decrease'}</li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
