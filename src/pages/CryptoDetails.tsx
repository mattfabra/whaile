import React, { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, TrendingUp, TrendingDown, Shield, PiggyBank, Coins, CreditCard, ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { formatDecimal } from "@/lib/utils";
import { StakeTokensDialog } from "@/components/staking/dialogs/StakeTokensDialog";
import { LendingActionDialog } from "@/components/lending/LendingActionDialog";
import { BorrowingActionDialog } from "@/components/lending/BorrowingActionDialog";
import { NewsCarousel } from "@/components/trading/crypto-market/NewsCarousel";
import { SwapDialog } from "@/components/trading/SwapDialog";
import { BuyCryptoDialog } from "@/components/trading/dialogs/BuyCryptoDialog";
import { CryptoInsuranceDialog } from "@/components/insurance/dialogs/CryptoInsuranceDialog";
import { ArrowUpDown } from "lucide-react";

const CryptoDetails = () => {
  const { symbol } = useParams<{ symbol: string }>();
  const navigate = useNavigate();
  const { prices, isLoading } = useCryptoPrices();
  
  // All hooks must be at the top to ensure consistent execution
  const [selectedTimeRange, setSelectedTimeRange] = useState("24h");
  const [stakingModalOpen, setStakingModalOpen] = useState(false);
  const [lendingModalOpen, setLendingModalOpen] = useState(false);
  const [borrowingModalOpen, setBorrowingModalOpen] = useState(false);
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [buyModalOpen, setBuyModalOpen] = useState(false);
  const [insuranceModalOpen, setInsuranceModalOpen] = useState(false);

  const cryptoData = useMemo(() => {
    if (!prices || !symbol) return null;
    return prices.find(crypto => 
      crypto.symbol.toLowerCase() === symbol.toLowerCase()
    );
  }, [prices, symbol]);

  // Calculate derived state consistently
  const isPositive = cryptoData ? cryptoData.change24h >= 0 : false;
  const changeIcon = isPositive ? TrendingUp : TrendingDown;
  const changeColor = isPositive ? "text-success" : "text-destructive";

  const handleOperation = (operation: string) => {
    if (!cryptoData) return;
    
    switch (operation) {
      case "buy":
        setBuyModalOpen(true);
        break;
      case "stake":
        setStakingModalOpen(true);
        break;
      case "lend":
        setLendingModalOpen(true);
        break;
      case "borrow":
        setBorrowingModalOpen(true);
        break;
      case "insure":
        setInsuranceModalOpen(true);
        break;
      case "swap":
        setSwapModalOpen(true);
        break;
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <main className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="animate-pulse space-y-6">
          <div className="h-10 bg-muted rounded w-32"></div>
          <div className="h-16 bg-muted rounded"></div>
          <div className="h-64 bg-muted rounded"></div>
        </div>
        {/* Always render modals to maintain hook consistency */}
        <StakeTokensDialog
          open={false}
          onOpenChange={() => {}}
          selectedAsset=""
          setSelectedAsset={() => {}}
        />
        <LendingActionDialog
          open={false}
          onClose={() => {}}
          token=""
        />
        <BorrowingActionDialog
          open={false}
          onClose={() => {}}
          token=""
        />
        <BuyCryptoDialog
          open={false}
          onClose={() => {}}
          token=""
        />
        <CryptoInsuranceDialog
          open={false}
          onClose={() => {}}
          token=""
        />
      </main>
    );
  }

  // Not found state
  if (!cryptoData) {
    return (
      <main className="container mx-auto px-4 py-6 max-w-4xl">
        <Button 
          variant="ghost" 
          onClick={() => navigate(-1)}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>
        <Card>
          <CardContent className="text-center py-12">
            <h2 className="text-xl font-semibold mb-2">Criptomoeda não encontrada</h2>
            <p className="text-muted-foreground">
              Não conseguimos encontrar dados para {symbol?.toUpperCase()}
            </p>
          </CardContent>
        </Card>
        {/* Always render modals to maintain hook consistency */}
        <StakeTokensDialog
          open={false}
          onOpenChange={() => {}}
          selectedAsset=""
          setSelectedAsset={() => {}}
        />
        <LendingActionDialog
          open={false}
          onClose={() => {}}
          token=""
        />
        <BorrowingActionDialog
          open={false}
          onClose={() => {}}
          token=""
        />
        <BuyCryptoDialog
          open={false}
          onClose={() => {}}
          token=""
        />
        <CryptoInsuranceDialog
          open={false}
          onClose={() => {}}
          token=""
        />
      </main>
    );
  }

  return (
    <main className="container mx-auto px-4 py-6 max-w-4xl space-y-6">
      {/* Header */}
      <Button 
        variant="ghost" 
        onClick={() => navigate('/?openCryptoMarket=true')}
        className="mb-6"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Voltar ao Mercado
      </Button>

      {/* Crypto Info Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-4">
              <CryptoLogo 
                symbol={cryptoData.symbol} 
                image={cryptoData.image} 
                size="lg" 
              />
              <div>
                <h1 className="text-2xl font-bold">{cryptoData.name}</h1>
                <Badge variant="secondary" className="mt-1">
                  {cryptoData.symbol}
                </Badge>
              </div>
            </div>
            
            <div className="text-right">
              <div className="text-3xl font-bold">
                ${formatDecimal(cryptoData.price, 2)}
              </div>
              <div className={`flex items-center justify-end space-x-1 ${changeColor}`}>
                {React.createElement(changeIcon, { className: "h-4 w-4" })}
                <span className="font-medium">
                  {isPositive ? "+" : ""}{formatDecimal(cryptoData.change24h, 2)}%
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Price Chart Placeholder */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Gráfico de Preços</CardTitle>
            <div className="flex space-x-1">
              {["1h", "24h", "7d", "30d", "90d"].map((period) => (
                <Button
                  key={period}
                  variant={selectedTimeRange === period ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedTimeRange(period)}
                >
                  {period}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-64 bg-gradient-to-r from-primary/10 to-primary/5 rounded-lg flex items-center justify-center">
            <p className="text-muted-foreground">
              Gráfico interativo de preços ({selectedTimeRange})
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Market Data */}
        <Card>
          <CardHeader>
            <CardTitle>Dados do Mercado</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Market Cap</span>
                <span className="font-medium">$2.1T</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">Volume 24h</span>
                <span className="font-medium">$45.2B</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">Circulating Supply</span>
                <span className="font-medium">19.8M {cryptoData.symbol}</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">All Time High</span>
                <span className="font-medium">$69,045</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">All Time Low</span>
                <span className="font-medium">$65.53</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Operations */}
        <Card>
          <CardHeader>
            <CardTitle>Operações Disponíveis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              onClick={() => handleOperation("buy")}
              className="w-full justify-start"
              variant="outline"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Comprar {cryptoData.symbol}
            </Button>
            
            <Button 
              onClick={() => handleOperation("swap")}
              className="w-full justify-start"
              variant="outline"
            >
              <ArrowUpDown className="h-4 w-4 mr-2" />
              Trocar {cryptoData.symbol}
            </Button>
            
            <Button 
              onClick={() => handleOperation("stake")}
              className="w-full justify-start"
              variant="outline"
            >
              <Coins className="h-4 w-4 mr-2" />
              Fazer Staking
            </Button>
            
            <Button 
              onClick={() => handleOperation("lend")}
              className="w-full justify-start"
              variant="outline"
            >
              <PiggyBank className="h-4 w-4 mr-2" />
              Emprestar
            </Button>
            
            <Button 
              onClick={() => handleOperation("borrow")}
              className="w-full justify-start"
              variant="outline"
            >
              <ChevronDown className="h-4 w-4 mr-2" />
              Pedir Empréstimo
            </Button>
            
            <Button 
              onClick={() => handleOperation("insure")}
              className="w-full justify-start"
              variant="outline"
            >
              <Shield className="h-4 w-4 mr-2" />
              Seguro DeFi
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* News Section */}
      <Card>
        <CardHeader>
          <CardTitle>Notícias e Análises</CardTitle>
        </CardHeader>
        <CardContent>
          <NewsCarousel 
            cryptoSymbol={cryptoData.symbol}
            cryptoName={cryptoData.name}
          />
        </CardContent>
      </Card>

      {/* Modals */}
      <StakeTokensDialog
        open={stakingModalOpen}
        onOpenChange={setStakingModalOpen}
        selectedAsset={cryptoData.symbol}
        setSelectedAsset={() => {}} // Not used in this context
      />

      <LendingActionDialog
        open={lendingModalOpen}
        onClose={() => setLendingModalOpen(false)}
        token={cryptoData.symbol}
      />

      <BorrowingActionDialog
        open={borrowingModalOpen}
        onClose={() => setBorrowingModalOpen(false)}
        token={cryptoData.symbol}
      />

      <SwapDialog
        open={swapModalOpen}
        onOpenChange={setSwapModalOpen}
        preselectedToken={cryptoData.symbol}
      />

      <BuyCryptoDialog
        open={buyModalOpen}
        onClose={() => setBuyModalOpen(false)}
        token={cryptoData.symbol}
      />

      <CryptoInsuranceDialog
        open={insuranceModalOpen}
        onClose={() => setInsuranceModalOpen(false)}
        token={cryptoData.symbol}
      />
    </main>
  );
};

export default CryptoDetails;