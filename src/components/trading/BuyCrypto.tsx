
import { Card } from "@/components/ui/card";

const mockCryptos = [
  { name: "Bitcoin", price: 42000, marketCap: "825B", change24h: 2.5, symbol: "BTC" },
  { name: "Ethereum", price: 2800, marketCap: "340B", change24h: -1.2, symbol: "ETH" },
  { name: "BNB", price: 310, marketCap: "48B", change24h: 0.8, symbol: "BNB" },
  { name: "Solana", price: 98, marketCap: "42B", change24h: 5.2, symbol: "SOL" },
];

export const BuyCrypto = () => {
  return (
    <Card className="p-4">
      <h2 className="mb-4 text-2xl font-semibold">Buy Crypto</h2>
      <div className="space-y-4">
        {mockCryptos.map((crypto, index) => (
          <div key={index} className="flex items-center justify-between border-b border-border pb-2">
            <div>
              <h3 className="font-medium">{crypto.name}</h3>
              <p className="text-sm text-muted-foreground">Market Cap: ${crypto.marketCap}</p>
            </div>
            <div className="text-right">
              <p className="font-medium">${crypto.price.toLocaleString()}</p>
              <p className={`text-sm ${crypto.change24h >= 0 ? 'text-success' : 'text-danger'}`}>
                {crypto.change24h > 0 ? '+' : ''}{crypto.change24h}%
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
