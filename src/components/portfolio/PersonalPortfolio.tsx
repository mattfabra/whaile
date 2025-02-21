
import { Card } from "@/components/ui/card";

const mockPortfolio = [
  { name: "Bitcoin", amount: 0.5, value: 21000, symbol: "BTC" },
  { name: "Ethereum", amount: 4.2, value: 2800, symbol: "ETH" },
  { name: "Solana", amount: 45.0, value: 98, symbol: "SOL" },
];

export const PersonalPortfolio = () => {
  return (
    <Card className="p-4">
      <h2 className="mb-4 text-2xl font-semibold">Personal Portfolio</h2>
      <div className="space-y-4">
        {mockPortfolio.map((crypto, index) => {
          const totalValue = crypto.amount * crypto.value;
          return (
            <div key={index} className="flex items-center justify-between border-b border-border pb-2">
              <div>
                <h3 className="font-medium">{crypto.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {crypto.amount} {crypto.symbol}
                </p>
              </div>
              <div className="text-right">
                <p className="font-medium">${totalValue.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">
                  ${crypto.value.toLocaleString()}/coin
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
