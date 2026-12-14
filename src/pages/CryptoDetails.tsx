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

import { LendingActionDialog } from "@/components/lending/LendingActionDialog";
import { BorrowingActionDialog } from "@/components/lending/BorrowingActionDialog";
import { NewsCarousel } from "@/components/trading/crypto-market/NewsCarousel";
import { SwapDialog } from "@/components/trading/SwapDialog";
import { BuyCryptoDialog } from "@/components/trading/dialogs/BuyCryptoDialog";

import { CryptoPriceChart } from "@/components/crypto/CryptoPriceChart";
import { ArrowUpDown } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage, intlLocale } from "@/lib/i18n/messages";

const CryptoDetails = () => {
  const { symbol } = useParams<{ symbol: string }>();
  const navigate = useNavigate();
  const { prices, isLoading } = useCryptoPrices();
  const { locale, t } = useLanguage();
  
  // All hooks must be at the top to ensure consistent execution
  const [selectedTimeRange, setSelectedTimeRange] = useState("24h");
  const [stakingModalOpen, setStakingModalOpen] = useState(false);
  const [lendingModalOpen, setLendingModalOpen] = useState(false);
  const [borrowingModalOpen, setBorrowingModalOpen] = useState(false);
  const [swapModalOpen, setSwapModalOpen] = useState(false);
  const [buyModalOpen, setBuyModalOpen] = useState(false);
  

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
      case "swap":
        setSwapModalOpen(true);
        break;
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <main className="container mx-auto px-4 py-6 max-w-4xl lg:max-w-6xl lg:px-6 lg:py-8">
        <div className="animate-pulse space-y-6">
          <div className="h-10 bg-muted rounded w-32"></div>
          <div className="h-16 bg-muted rounded"></div>
          <div className="h-64 bg-muted rounded"></div>
        </div>
      </main>
    );
  }

  // Not found state
  if (!cryptoData) {
    return (
      <main className="container mx-auto px-4 py-6 max-w-4xl lg:max-w-6xl lg:px-6 lg:py-8">
        <Button 
          variant="ghost" 
          onClick={() => navigate(-1)}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          {t("common.back")}
        </Button>
        <Card>
          <CardContent className="text-center py-12">
            <h2 className="text-xl font-semibold mb-2">{t("cryptoDetails.notFoundTitle")}</h2>
            <p className="text-muted-foreground">
              {fillMessage(t("cryptoDetails.notFoundBody"), symbol?.toUpperCase() ?? "")}
            </p>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="container mx-auto px-4 py-6 max-w-4xl space-y-6 lg:max-w-6xl lg:px-6 lg:py-8">
      {/* Header */}
      <Button 
        variant="ghost" 
        onClick={() => navigate('/?openCryptoMarket=true')}
        className="mb-6"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        {t("cryptoDetails.backToMarket")}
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

      {/* Real-time Price Chart */}
      <CryptoPriceChart
        symbol={cryptoData.symbol}
        timeRange={selectedTimeRange as any}
        onTimeRangeChange={setSelectedTimeRange as any}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Market Data */}
        <Card>
          <CardHeader>
            <CardTitle>{t("cryptoDetails.marketData")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Market Cap</span>
                <span className="font-medium">
                  {cryptoData.marketCap 
                    ? `$${(cryptoData.marketCap / 1e9).toFixed(1)}B`
                    : 'N/A'
                  }
                </span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">Volume 24h</span>
                <span className="font-medium">
                  {cryptoData.volume24h 
                    ? `$${(cryptoData.volume24h / 1e9).toFixed(1)}B`
                    : 'N/A'
                  }
                </span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("cryptoDetails.currentPrice")}</span>
                <span className="font-medium">${formatDecimal(cryptoData.price, 2)}</span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("cryptoDetails.change24h")}</span>
                <span className={`font-medium ${changeColor}`}>
                  {isPositive ? "+" : ""}{formatDecimal(cryptoData.change24h, 2)}%
                </span>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t("cryptoDetails.lastUpdate")}</span>
                <span className="font-medium text-xs">
                  {new Date(cryptoData.lastUpdated).toLocaleTimeString(intlLocale(locale))}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Operations */}
        <Card>
          <CardHeader>
            <CardTitle>{t("cryptoDetails.operations")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button 
              onClick={() => handleOperation("buy")}
              className="w-full justify-start"
              variant="outline"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              {fillMessage(t("cryptoDetails.buySymbol"), cryptoData.symbol)}
            </Button>
            
            <Button 
              onClick={() => handleOperation("swap")}
              className="w-full justify-start"
              variant="outline"
            >
              <ArrowUpDown className="h-4 w-4 mr-2" />
              {fillMessage(t("cryptoDetails.swapSymbol"), cryptoData.symbol)}
            </Button>
            
            <Button 
              onClick={() => handleOperation("stake")}
              className="w-full justify-start"
              variant="outline"
            >
              <Coins className="h-4 w-4 mr-2" />
              {t("cryptoDetails.stake")}
            </Button>
            
            <Button 
              onClick={() => handleOperation("lend")}
              className="w-full justify-start"
              variant="outline"
            >
              <PiggyBank className="h-4 w-4 mr-2" />
              {t("cryptoDetails.lend")}
            </Button>
            
            <Button 
              onClick={() => handleOperation("borrow")}
              className="w-full justify-start"
              variant="outline"
            >
              <ChevronDown className="h-4 w-4 mr-2" />
              {t("cryptoDetails.borrow")}
            </Button>
            
            <Button 
              onClick={() => handleOperation("insure")}
              className="w-full justify-start"
              variant="outline"
            >
              <Shield className="h-4 w-4 mr-2" />
              {t("cryptoDetails.defiInsurance")}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* News Section */}
      <Card>
        <CardHeader>
          <CardTitle>{t("cryptoDetails.newsTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <NewsCarousel 
            cryptoSymbol={cryptoData.symbol}
            cryptoName={cryptoData.name}
          />
        </CardContent>
      </Card>

      {/* Modals */}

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

    </main>
  );
};

export default CryptoDetails;
