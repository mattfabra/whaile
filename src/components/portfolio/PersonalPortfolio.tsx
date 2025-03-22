
import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Wallet } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const mockPortfolio = [
  { name: "Bitcoin", amount: 0.5, value: 21000, symbol: "BTC", change: 2.5, previousValue: 20500, volatility: "high" },
  { name: "Ethereum", amount: 4.2, value: 2800, symbol: "ETH", change: -1.2, previousValue: 2835, volatility: "medium" },
  { name: "Solana", amount: 45.0, value: 98, symbol: "SOL", change: 5.2, previousValue: 93, volatility: "high" },
];

export const PersonalPortfolio = () => {
  const totalValue = mockPortfolio.reduce((acc, crypto) => acc + (crypto.amount * crypto.value), 0);
  const previousTotalValue = mockPortfolio.reduce((acc, crypto) => acc + (crypto.amount * crypto.previousValue), 0);
  const totalChange = ((totalValue - previousTotalValue) / previousTotalValue) * 100;

  return (
    <Dialog>
      <Card className="p-4">
        <DialogTrigger asChild>
          <div className="cursor-pointer">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-semibold">Personal Portfolio</h2>
              <Wallet className="h-5 w-5 text-primary ml-2" />
            </div>
            
            {/* Compact list of cryptocurrencies */}
            <div className="space-y-2">
              {mockPortfolio.map((crypto, index) => (
                <div 
                  key={index} 
                  className="relative overflow-hidden rounded-lg bg-card hover:bg-accent/5 transition-colors p-2 border border-border"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-xs font-bold">{crypto.symbol}</span>
                      </div>
                      <div>
                        <h3 className="text-sm font-medium">{crypto.name}</h3>
                        <p className="text-xs">
                          {crypto.amount} {crypto.symbol}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-medium ${crypto.change >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {crypto.change > 0 ? '+' : ''}{crypto.change}%
                      </p>
                      <div className="flex items-center justify-end">
                        {crypto.change >= 0 ? (
                          <TrendingUp className="h-3 w-3 text-success" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-destructive" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Portfolio Analysis</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="p-4 bg-muted rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm">Total Portfolio Value</span>
                <span className="font-bold">${totalValue.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">24h Change</span>
                <span className={`font-bold ${totalChange >= 0 ? 'text-success' : 'text-destructive'}`}>
                  {totalChange > 0 ? '+' : ''}{totalChange.toFixed(2)}%
                </span>
              </div>
            </div>
            
            <div className="space-y-4">
              <h4 className="text-sm font-semibold">Portfolio Facts</h4>
              {mockPortfolio.map((crypto, index) => (
                <div key={index} className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-xs font-bold">{crypto.symbol}</span>
                    </div>
                    <span className="text-sm">{crypto.name}</span>
                  </div>
                  <span className={`text-sm font-medium ${crypto.change >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {crypto.change > 0 ? '+' : ''}{crypto.change}% (24h)
                  </span>
                </div>
              ))}
            </div>

            <div className="text-sm text-muted-foreground space-y-2">
              <h4 className="font-semibold text-foreground">Objective Market Data</h4>
              <ul className="space-y-1">
                <li>• Asset allocation diversity: {mockPortfolio.length} different cryptocurrencies</li>
                <li>• Portfolio volatility composition: {mockPortfolio.filter(c => c.volatility === "high").length} high volatility assets</li>
                <li>• 24h portfolio movement: {Math.abs(totalChange).toFixed(2)}% {totalChange >= 0 ? 'increase' : 'decrease'}</li>
              </ul>
            </div>
          </div>
        </DialogContent>
      </Card>
    </Dialog>
  );
};
