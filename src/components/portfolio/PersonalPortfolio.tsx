
import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Wallet } from "lucide-react";

const mockPortfolio = [
  { name: "Bitcoin", amount: 0.5, value: 21000, symbol: "BTC", change: 2.5 },
  { name: "Ethereum", amount: 4.2, value: 2800, symbol: "ETH", change: -1.2 },
  { name: "Solana", amount: 45.0, value: 98, symbol: "SOL", change: 5.2 },
];

export const PersonalPortfolio = () => {
  return (
    <Card className="p-4">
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
    </Card>
  );
};
