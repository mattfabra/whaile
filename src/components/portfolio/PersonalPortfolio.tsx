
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
  { name: "Bitcoin", amount: 0.5, value: 21000, symbol: "BTC", change: 2.5, previousValue: 20500 },
  { name: "Ethereum", amount: 4.2, value: 2800, symbol: "ETH", change: -1.2, previousValue: 2835 },
  { name: "Solana", amount: 45.0, value: 98, symbol: "SOL", change: 5.2, previousValue: 93 },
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
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-semibold">Personal Portfolio</h2>
              <Wallet className="h-6 w-6 text-primary" />
            </div>
            <div className="space-y-4">
              {mockPortfolio.map((crypto, index) => {
                const totalValue = crypto.amount * crypto.value;
                return (
                  <div 
                    key={index} 
                    className="relative overflow-hidden rounded-lg bg-card hover:bg-accent/5 transition-colors p-4 border border-border"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                          <span className="text-xs font-bold">{crypto.symbol}</span>
                        </div>
                        <h3 className="font-medium">{crypto.name}</h3>
                      </div>
                      {crypto.change >= 0 ? (
                        <TrendingUp className="h-4 w-4 text-success" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-danger" />
                      )}
                    </div>
                    <div className="flex justify-between items-end">
                      <div>
                        <p className="text-sm text-muted-foreground">Amount</p>
                        <p className="font-medium">
                          {crypto.amount} {crypto.symbol}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Value</p>
                        <p className="font-medium">${totalValue.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Portfolio Report</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="p-4 bg-muted rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm">Total Portfolio Value</span>
                <span className="font-bold">${totalValue.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">24h Change</span>
                <span className={`font-bold ${totalChange >= 0 ? 'text-success' : 'text-danger'}`}>
                  {totalChange > 0 ? '+' : ''}{totalChange.toFixed(2)}%
                </span>
              </div>
            </div>
            
            <div className="space-y-4">
              <h4 className="text-sm font-semibold">Performance Breakdown</h4>
              {mockPortfolio.map((crypto, index) => {
                const valueDiff = (crypto.value - crypto.previousValue) * crypto.amount;
                return (
                  <div key={index} className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-xs font-bold">{crypto.symbol}</span>
                      </div>
                      <span className="text-sm">{crypto.name}</span>
                    </div>
                    <span className={`text-sm font-medium ${valueDiff >= 0 ? 'text-success' : 'text-danger'}`}>
                      {valueDiff > 0 ? '+' : ''}{valueDiff.toFixed(2)} USD
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="text-sm text-muted-foreground">
              <h4 className="font-semibold mb-2">Recommendations</h4>
              <ul className="space-y-1">
                <li>• Consider taking profits on Solana (+5.2%)</li>
                <li>• Watch Ethereum for buying opportunity (-1.2%)</li>
                <li>• Portfolio diversity is good, maintain current allocation</li>
              </ul>
            </div>
          </div>
        </DialogContent>
      </Card>
    </Dialog>
  );
};
