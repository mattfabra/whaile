
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  DollarSign, 
  TrendingUp, 
  ChartBar, 
  Sparkles, 
  BookmarkIcon, 
  Info
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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

const memeCryptos = [
  { name: "PEPE", price: 0.000001234, marketCap: "420M", change24h: 25.5, symbol: "PEPE" },
  { name: "DOGE", price: 0.12, marketCap: "15B", change24h: 8.7, symbol: "DOGE" },
  { name: "SHIB", price: 0.00002345, marketCap: "12B", change24h: 12.3, symbol: "SHIB" },
];

const marketCaps = [
  { name: "Bitcoin", price: 42000, marketCap: "825B", change24h: 2.5, symbol: "BTC" },
  { name: "Ethereum", price: 2800, marketCap: "340B", change24h: -1.2, symbol: "ETH" },
  { name: "BNB", price: 310, marketCap: "48B", change24h: 0.8, symbol: "BNB" },
];

const categoryDescriptions = {
  main: "Principais criptomoedas por valor de mercado e adoção global",
  hot: "Criptomoedas com maior crescimento nas últimas 24 horas",
  meme: "Tokens populares baseados em memes com alta volatilidade",
  watchlist: "Sua lista personalizada de criptomoedas favoritas",
  cap: "Criptomoedas classificadas por capitalização de mercado"
};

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
            <p className="text-sm text-muted-foreground">Cap: ${crypto.marketCap}</p>
          </div>
          <div className="text-right">
            <p className="font-medium">${crypto.price.toLocaleString()}</p>
            <p className={`text-sm ${crypto.change24h >= 0 ? 'text-success' : 'text-destructive'} flex items-center justify-end`}>
              {crypto.change24h > 0 ? '+' : ''}{crypto.change24h}%
              {crypto.change24h > 5 && <TrendingUp className="h-3 w-3 ml-1" />}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

const CategoryDescription = ({ description }: { description: string }) => (
  <div className="mb-3 text-sm text-muted-foreground bg-muted/30 p-2 rounded-md">
    <p>{description}</p>
  </div>
);

export const BuyCrypto = () => {
  const isMobile = useIsMobile();
  
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-semibold">Crypto Trends</h2>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="h-4 w-4 text-muted-foreground cursor-help" />
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs">Categorias diferentes de criptomoedas baseadas em capitalização de mercado, crescimento e popularidade</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
      
      <Tabs defaultValue="main" className="w-full">
        <TabsList className="w-full grid grid-cols-5 mb-4">
          {/* Improved tab triggers with consistent spacing and better mobile display */}
          <TabsTrigger value="main" className="flex flex-col items-center justify-center px-1 py-1.5 h-auto">
            <DollarSign className="h-4 w-4 mb-0.5" />
            <span className="text-[10px] sm:text-xs truncate w-full text-center">Principais</span>
          </TabsTrigger>
          <TabsTrigger value="hot" className="flex flex-col items-center justify-center px-1 py-1.5 h-auto">
            <TrendingUp className="h-4 w-4 mb-0.5" />
            <span className="text-[10px] sm:text-xs truncate w-full text-center">Em Alta</span>
          </TabsTrigger>
          <TabsTrigger value="meme" className="flex flex-col items-center justify-center px-1 py-1.5 h-auto">
            <Sparkles className="h-4 w-4 mb-0.5" />
            <span className="text-[10px] sm:text-xs truncate w-full text-center">Memes</span>
          </TabsTrigger>
          <TabsTrigger value="watchlist" className="flex flex-col items-center justify-center px-1 py-1.5 h-auto">
            <BookmarkIcon className="h-4 w-4 mb-0.5" />
            <span className="text-[10px] sm:text-xs truncate w-full text-center">Favoritas</span>
          </TabsTrigger>
          <TabsTrigger value="cap" className="flex flex-col items-center justify-center px-1 py-1.5 h-auto">
            <ChartBar className="h-4 w-4 mb-0.5" />
            <span className="text-[10px] sm:text-xs truncate w-full text-center">Market Cap</span>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="main">
          <CategoryDescription description={categoryDescriptions.main} />
          <CryptoList cryptos={mainCryptos} />
        </TabsContent>
        <TabsContent value="hot">
          <CategoryDescription description={categoryDescriptions.hot} />
          <CryptoList cryptos={hotCryptos} />
        </TabsContent>
        <TabsContent value="meme">
          <CategoryDescription description={categoryDescriptions.meme} />
          <CryptoList cryptos={memeCryptos} />
        </TabsContent>
        <TabsContent value="watchlist">
          <CategoryDescription description={categoryDescriptions.watchlist} />
          <CryptoList cryptos={[
            { name: "Ethereum", price: 2800, marketCap: "340B", change24h: -1.2, symbol: "ETH" },
            { name: "Solana", price: 98, marketCap: "42B", change24h: 15.2, symbol: "SOL" },
            { name: "PEPE", price: 0.000001234, marketCap: "420M", change24h: 25.5, symbol: "PEPE" },
          ]} />
        </TabsContent>
        <TabsContent value="cap">
          <CategoryDescription description={categoryDescriptions.cap} />
          <CryptoList cryptos={marketCaps} />
        </TabsContent>
      </Tabs>
    </Card>
  );
};
