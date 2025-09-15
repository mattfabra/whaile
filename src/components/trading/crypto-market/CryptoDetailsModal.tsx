import React, { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  X, 
  TrendingUp, 
  TrendingDown, 
  ShoppingCart, 
  Coins,
  Shield,
  DollarSign,
  Receipt,
  BarChart3,
  ExternalLink
} from "lucide-react";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { formatDecimal } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import type { CryptoPrice } from "@/services/crypto/types";
import { NewsCarousel } from "./NewsCarousel";
import { StakeTokensDialog } from "@/components/staking/dialogs/StakeTokensDialog";
import { LendingActionDialog } from "@/components/lending/LendingActionDialog";
import { BorrowingActionDialog } from "@/components/lending/BorrowingActionDialog";

interface CryptoDetailsModalProps {
  crypto: CryptoPrice | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const CryptoDetailsModal: React.FC<CryptoDetailsModalProps> = ({
  crypto,
  open,
  onOpenChange
}) => {
  // Hooks must always be called in the same order - NEVER use early return before hooks
  const navigate = useNavigate();
  const [selectedTimeRange, setSelectedTimeRange] = useState("24h");
  const [stakingModalOpen, setStakingModalOpen] = useState(false);
  const [lendingModalOpen, setLendingModalOpen] = useState(false);
  const [borrowingModalOpen, setBorrowingModalOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("");

  const handleOperation = (operation: string) => {
    if (!crypto) return;
    
    switch (operation) {
      case "buy":
        navigate(`/buy/${crypto.symbol.toLowerCase()}?from=cryptomarket`);
        onOpenChange(false);
        break;
      case "stake":
        setSelectedAsset(crypto.symbol);
        setStakingModalOpen(true);
        break;
      case "lend":
        setSelectedAsset(crypto.symbol);
        setLendingModalOpen(true);
        break;
      case "borrow":
        setSelectedAsset(crypto.symbol);
        setBorrowingModalOpen(true);
        break;
      case "insurance":
        navigate(`/blockchain-insurance?asset=${crypto.symbol}&from=cryptomarket`);
        onOpenChange(false);
        break;
      default:
        break;
    }
  };

  // Only calculate mockMarketData when crypto exists
  const mockMarketData = crypto ? {
    marketCap: crypto.marketCap,
    volume24h: crypto.volume24h,
    circulatingSupply: Math.floor(crypto.marketCap / crypto.price),
    ath: crypto.price * (1 + Math.random() * 2), // Mock ATH
    atl: crypto.price * (0.1 + Math.random() * 0.3), // Mock ATL
  } : null;

  const timeRanges = [
    { label: "1H", value: "1h" },
    { label: "24H", value: "24h" },
    { label: "7D", value: "7d" },
    { label: "30D", value: "30d" },
    { label: "1Y", value: "1y" },
    { label: "MAX", value: "max" }
  ];

  return (
    <Dialog open={open && !!crypto} onOpenChange={onOpenChange}>
      {crypto && (
        <DialogContent className="w-[95vw] h-[95vh] max-w-4xl p-0 gap-0">
          <ScrollArea className="h-full">
            <div className="relative">
              {/* Header fixo */}
              <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b border-border p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <CryptoLogo 
                      symbol={crypto.symbol} 
                      image={crypto.image} 
                      size="lg"
                    />
                    <div>
                      <div className="flex items-center space-x-2">
                        <h2 className="text-2xl font-bold">{crypto.name}</h2>
                        <Badge variant="secondary">{crypto.symbol}</Badge>
                      </div>
                      <div className="flex items-center space-x-4 mt-2">
                        <span className="text-3xl font-bold">
                          ${formatDecimal(crypto.price, 2)}
                        </span>
                        <div className={`flex items-center space-x-1 ${
                          crypto.change24h >= 0 ? 'text-success' : 'text-destructive'
                        }`}>
                          {crypto.change24h >= 0 ? (
                            <TrendingUp className="h-5 w-5" />
                          ) : (
                            <TrendingDown className="h-5 w-5" />
                          )}
                          <span className="text-lg font-semibold">
                            {crypto.change24h >= 0 ? '+' : ''}{formatDecimal(crypto.change24h, 2)}%
                          </span>
                          <span className="text-sm text-muted-foreground">24h</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onOpenChange(false)}
                    className="absolute right-4 top-4"
                  >
                    <X className="h-6 w-6" />
                  </Button>
                </div>
              </div>

              {/* Conteúdo */}
              <div className="p-6 space-y-8">
                {/* Gráfico e Range Selector */}
                <Card className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold">Gráfico de Preços</h3>
                    <div className="flex space-x-1">
                      {timeRanges.map((range) => (
                        <Button
                          key={range.value}
                          variant={selectedTimeRange === range.value ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setSelectedTimeRange(range.value)}
                        >
                          {range.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                  
                  {/* Mock Chart Placeholder */}
                  <div className="h-64 bg-muted/20 rounded-lg flex items-center justify-center">
                    <div className="text-center">
                      <BarChart3 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <p className="text-muted-foreground">
                        Gráfico interativo para {crypto.name} - {selectedTimeRange}
                      </p>
                    </div>
                  </div>
                </Card>

                {/* Market Data */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Dados do Mercado</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Card className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Market Cap</p>
                          <p className="text-xl font-bold">
                            ${mockMarketData ? (mockMarketData.marketCap / 1e9).toFixed(2) : '0'}B
                          </p>
                        </div>
                        <DollarSign className="h-8 w-8 text-primary" />
                      </div>
                    </Card>

                    <Card className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Volume 24h</p>
                          <p className="text-xl font-bold">
                            ${mockMarketData ? (mockMarketData.volume24h / 1e9).toFixed(2) : '0'}B
                          </p>
                        </div>
                        <BarChart3 className="h-8 w-8 text-info" />
                      </div>
                    </Card>

                    <Card className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">Circulating Supply</p>
                          <p className="text-xl font-bold">
                            {mockMarketData ? (mockMarketData.circulatingSupply / 1e6).toFixed(2) : '0'}M
                          </p>
                        </div>
                        <Coins className="h-8 w-8 text-warning" />
                      </div>
                    </Card>

                    <Card className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">ATH (All Time High)</p>
                          <p className="text-xl font-bold text-success">
                            ${mockMarketData ? formatDecimal(mockMarketData.ath, 2) : '0'}
                          </p>
                        </div>
                        <TrendingUp className="h-8 w-8 text-success" />
                      </div>
                    </Card>

                    <Card className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">ATL (All Time Low)</p>
                          <p className="text-xl font-bold text-destructive">
                            ${mockMarketData ? formatDecimal(mockMarketData.atl, 4) : '0'}
                          </p>
                        </div>
                        <TrendingDown className="h-8 w-8 text-destructive" />
                      </div>
                    </Card>
                  </div>
                </div>

                {/* Operation Shortcuts */}
                <div>
                  <h3 className="text-lg font-semibold mb-4">Operações Disponíveis</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <Button
                      size="lg"
                      className="h-16 flex-col space-y-2"
                      onClick={() => handleOperation('buy')}
                    >
                      <ShoppingCart className="h-6 w-6" />
                      <span>Comprar</span>
                    </Button>

                    <Button
                      size="lg"
                      variant="outline"
                      className="h-16 flex-col space-y-2"
                      onClick={() => handleOperation('stake')}
                    >
                      <Coins className="h-6 w-6" />
                      <span>Staking</span>
                    </Button>

                    <Button
                      size="lg"
                      variant="outline"
                      className="h-16 flex-col space-y-2"
                      onClick={() => handleOperation('lend')}
                    >
                      <DollarSign className="h-6 w-6" />
                      <span>Empréstimo</span>
                    </Button>

                    <Button
                      size="lg"
                      variant="outline"
                      className="h-16 flex-col space-y-2"
                      onClick={() => handleOperation('borrow')}
                    >
                      <Receipt className="h-6 w-6" />
                      <span>Tomar Emprestado</span>
                    </Button>

                    <Button
                      size="lg"
                      variant="outline"
                      className="h-16 flex-col space-y-2 md:col-span-2 lg:col-span-1"
                      onClick={() => handleOperation('insurance')}
                    >
                      <Shield className="h-6 w-6" />
                      <span>Seguro</span>
                    </Button>
                  </div>
                </div>

                {/* News Carousel */}
                <NewsCarousel cryptoSymbol={crypto.symbol} cryptoName={crypto.name} />
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      )}

      {/* Staking Modal */}
      <StakeTokensDialog
        open={stakingModalOpen}
        onOpenChange={setStakingModalOpen}
        selectedAsset={selectedAsset}
        setSelectedAsset={setSelectedAsset}
      />

      {/* Lending Modal */}
      <LendingActionDialog
        open={lendingModalOpen}
        onClose={() => setLendingModalOpen(false)}
        token={selectedAsset}
      />

      {/* Borrowing Modal */}
      <BorrowingActionDialog
        open={borrowingModalOpen}
        onClose={() => setBorrowingModalOpen(false)}
        token={selectedAsset}
      />
    </Dialog>
  );
};