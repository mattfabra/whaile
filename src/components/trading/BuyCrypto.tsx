import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DollarSign, TrendingUp, ChartBar } from "lucide-react";
import { useNavigate } from "react-router-dom";

const mainCryptos = [
  { name: "Bitcoin", price: 42000, marketCap: "825B", change24h: 2.5, symbol: "BTC" },
  { name: "Ethereum", price: 2800, marketCap: "340B", change24h: -1.2, symbol: "ETH" },
  { name: "BNB", price: 310, marketCap: "48B", change24h: 0.8, symbol: "BNB" },
];

const hotCryptos = [
  { name: "Solana", price: 98, marketCap: "42B", change24h: 15.2, symbol: "SOL" },
  { name: "Avalanche", price: 35, marketCap: "12B", change24h: 12.5, symbol: "AVAX" },
  { name: "Polygon", price: 0.85, marketCap: "8B", change24h: 8.4, symbol: "MATIC" },
];

const marketCaps = [
  { name: "Bitcoin", price: 42000, marketCap: "825B", change24h: 2.5, symbol: "BTC" },
  { name: "Ethereum", price: 2800, marketCap: "340B", change24h: -1.2, symbol: "ETH" },
  { name: "BNB", price: 310, marketCap: "48B", change24h: 0.8, symbol: "BNB" },
];

const CryptoList = ({ cryptos }: { cryptos: typeof mainCryptos }) => {
  const navigate = useNavigate();
  
  return (
    <div className="space-y-4">
      {cryptos.map((crypto, index) => (
        <div 
          key={index} 
          className="flex items-center justify-between border-b border-border pb-2 cursor-pointer hover:bg-accent/5 transition-colors p-2 rounded-lg"
          onClick={() => navigate(`/buy/${crypto.symbol}`)}
        >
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
  );
};

export const BuyCrypto = () => {
  return (
    <Card className="p-4">
      <h2 className="mb-4 text-2xl font-semibold">Buy Crypto</h2>
      <Tabs defaultValue="main" className="w-full">
        <TabsList className="w-full grid grid-cols-3 mb-4">
          <TabsTrigger value="main" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            <span className="hidden sm:inline">Main Cryptos</span>
          </TabsTrigger>
          <TabsTrigger value="hot" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">Hot Cryptos</span>
          </TabsTrigger>
          <TabsTrigger value="cap" className="flex items-center gap-2">
            <ChartBar className="h-4 w-4" />
            <span className="hidden sm:inline">Market Caps</span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="main">
          <CryptoList cryptos={mainCryptos} />
        </TabsContent>
        <TabsContent value="hot">
          <CryptoList cryptos={hotCryptos} />
        </TabsContent>
        <TabsContent value="cap">
          <CryptoList cryptos={marketCaps} />
        </TabsContent>
      </Tabs>
    </Card>
  );
};
