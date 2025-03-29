
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  DollarSign, 
  TrendingUp, 
  ChartBar, 
  Sparkles, 
  Star, 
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
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useEffect, useState } from "react";
import { useFavorites } from "@/hooks/useFavorites";
import { CryptoPrice } from "@/services/crypto/types";

// Number of cryptocurrencies to display per category
const ITEMS_PER_CATEGORY = 5;

const categoryDescriptions = {
  main: "Principais criptomoedas por valor de mercado e adoção global",
  hot: "Criptomoedas com maior crescimento nas últimas 24 horas",
  meme: "Tokens populares baseados em memes com alta volatilidade",
  watchlist: "Sua lista personalizada de criptomoedas favoritas",
  cap: "Criptomoedas classificadas por capitalização de mercado"
};

// Função para determinar se uma criptomoeda é um memecoin
const isMemeToken = (symbol: string): boolean => {
  const memeTokens = ['DOGE', 'SHIB', 'PEPE', 'FLOKI', 'BONK', 'MONA', 'BABYDOGE', 'ELON', 'SAMO', 'HOGE'];
  return memeTokens.includes(symbol.toUpperCase());
};

const CryptoList = ({ cryptos, onRefresh }: { cryptos: CryptoPrice[], onRefresh?: () => void }) => {
  const navigate = useNavigate();
  
  return (
    <div className="space-y-4">
      {cryptos.length === 0 ? (
        <div className="text-center py-6 text-muted-foreground">
          <p>Não foram encontradas criptomoedas nesta categoria.</p>
          {onRefresh && (
            <button 
              onClick={onRefresh} 
              className="mt-2 text-sm underline hover:text-primary"
            >
              Atualizar
            </button>
          )}
        </div>
      ) : (
        cryptos.map((crypto, index) => (
          <div 
            key={index} 
            className="flex items-center justify-between border-b border-border pb-2 cursor-pointer hover:bg-accent/5 transition-colors p-2 rounded-lg"
            onClick={() => navigate(`/buy/${crypto.symbol}`)}
          >
            <div>
              <h3 className="font-medium">{crypto.name}</h3>
              <p className="text-sm text-muted-foreground">Cap: ${crypto.marketCap.toLocaleString()}</p>
            </div>
            <div className="text-right">
              <p className="font-medium">${crypto.price.toLocaleString()}</p>
              <p className={`text-sm ${crypto.change24h >= 0 ? 'text-success' : 'text-destructive'} flex items-center justify-end`}>
                {crypto.change24h > 0 ? '+' : ''}{crypto.change24h.toFixed(2)}%
                {crypto.change24h > 5 && <TrendingUp className="h-3 w-3 ml-1" />}
              </p>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

const CategoryDescription = ({ description }: { description: string }) => (
  <div className="mb-4 text-sm text-muted-foreground bg-muted/30 p-3 rounded-md">
    <p>{description}</p>
  </div>
);

export const BuyCrypto = () => {
  const isMobile = useIsMobile();
  const { prices, isLoading, refreshPrices } = useCryptoPrices();
  const { favorites } = useFavorites();
  const [categorizedCryptos, setCategorizedCryptos] = useState<{
    main: CryptoPrice[];
    hot: CryptoPrice[];
    meme: CryptoPrice[];
    watchlist: CryptoPrice[];
    cap: CryptoPrice[];
  }>({
    main: [],
    hot: [],
    meme: [],
    watchlist: [],
    cap: []
  });
  
  // Categorizar criptomoedas com base em seus atributos
  useEffect(() => {
    if (prices.length > 0 && !isLoading) {
      // Copiar o array de preços para evitar modificar o original
      const pricesCopy = [...prices];
      
      // Principais por capitalização de mercado
      const mainCryptos = pricesCopy
        .sort((a, b) => b.marketCap - a.marketCap)
        .slice(0, ITEMS_PER_CATEGORY);
      
      // Em alta (maiores valorizações)
      const hotCryptos = pricesCopy
        .sort((a, b) => b.change24h - a.change24h)
        .filter(crypto => crypto.change24h > 0)
        .slice(0, ITEMS_PER_CATEGORY);
      
      // Memecoins
      const memeCryptos = pricesCopy
        .filter(crypto => isMemeToken(crypto.symbol))
        .sort((a, b) => b.volume24h - a.volume24h)
        .slice(0, ITEMS_PER_CATEGORY);
      
      // Lista de favoritos
      const watchlistCryptos = pricesCopy
        .filter(crypto => favorites.includes(crypto.symbol));
      
      // Por capitalização de mercado
      const capCryptos = pricesCopy
        .sort((a, b) => b.marketCap - a.marketCap)
        .slice(0, ITEMS_PER_CATEGORY);
      
      setCategorizedCryptos({
        main: mainCryptos,
        hot: hotCryptos,
        meme: memeCryptos,
        watchlist: watchlistCryptos,
        cap: capCryptos
      });
    }
  }, [prices, isLoading, favorites]);
  
  return (
    <Card className="p-5 shadow-md">
      <div className="flex items-center justify-between mb-5">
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
        <TabsList className="w-full grid grid-cols-5 mb-5 h-auto px-1 py-2 bg-background/80 border border-border/40 shadow-sm">
          <TabsTrigger value="main" className="flex flex-col items-center justify-center px-1 py-2 h-auto space-y-1">
            <DollarSign className="h-4 w-4" />
            <span className="text-[11px] sm:text-xs whitespace-normal text-center font-medium">Principais</span>
          </TabsTrigger>
          <TabsTrigger value="hot" className="flex flex-col items-center justify-center px-1 py-2 h-auto space-y-1">
            <TrendingUp className="h-4 w-4" />
            <span className="text-[11px] sm:text-xs whitespace-normal text-center font-medium">Em Alta</span>
          </TabsTrigger>
          <TabsTrigger value="meme" className="flex flex-col items-center justify-center px-1 py-2 h-auto space-y-1">
            <Sparkles className="h-4 w-4" />
            <span className="text-[11px] sm:text-xs whitespace-normal text-center font-medium">Memes</span>
          </TabsTrigger>
          <TabsTrigger value="watchlist" className="flex flex-col items-center justify-center px-1 py-2 h-auto space-y-1">
            <Star className="h-4 w-4" />
            <span className="text-[11px] sm:text-xs whitespace-normal text-center font-medium">Favoritas</span>
          </TabsTrigger>
          <TabsTrigger value="cap" className="flex flex-col items-center justify-center px-1 py-2 h-auto space-y-1">
            <ChartBar className="h-4 w-4" />
            <span className="text-[11px] sm:text-xs whitespace-normal text-center font-medium">Market Cap</span>
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="main" className="animate-fade-in">
          <CategoryDescription description={categoryDescriptions.main} />
          <CryptoList cryptos={categorizedCryptos.main} onRefresh={refreshPrices} />
        </TabsContent>
        <TabsContent value="hot" className="animate-fade-in">
          <CategoryDescription description={categoryDescriptions.hot} />
          <CryptoList cryptos={categorizedCryptos.hot} onRefresh={refreshPrices} />
        </TabsContent>
        <TabsContent value="meme" className="animate-fade-in">
          <CategoryDescription description={categoryDescriptions.meme} />
          <CryptoList cryptos={categorizedCryptos.meme} onRefresh={refreshPrices} />
        </TabsContent>
        <TabsContent value="watchlist" className="animate-fade-in">
          <CategoryDescription description={categoryDescriptions.watchlist} />
          <CryptoList cryptos={categorizedCryptos.watchlist} onRefresh={refreshPrices} />
        </TabsContent>
        <TabsContent value="cap" className="animate-fade-in">
          <CategoryDescription description={categoryDescriptions.cap} />
          <CryptoList cryptos={categorizedCryptos.cap} onRefresh={refreshPrices} />
        </TabsContent>
      </Tabs>
    </Card>
  );
};
