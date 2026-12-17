
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FluidTabs, type FluidTabItem } from "@/components/ui/fluid-tabs";
import { ArrowLeftRight, Search } from "lucide-react";
import { SwapPanel } from "./quick-trade/SwapPanel";
import { TokenSearchPanel } from "./market/TokenSearchPanel";
import { TradingConfirmationDialog } from "./quick-trade/TradingConfirmationDialog";
import { TradeDetails } from "./types";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage } from "@/lib/i18n/messages";

export const QuickTrade = () => {
  const { t } = useLanguage();
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [quickTradeTab, setQuickTradeTab] = useState("cripto");
  
  const [tradeDetails, setTradeDetails] = useState<TradeDetails | null>(null);
  const [tradeKey, setTradeKey] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);
  const { refreshPrices } = useCryptoPrices();
  
  // CRITICAL: Usar saldos ON-CHAIN, não do WalletContext (que pode ser local/mock)
  const { assets, getAssetBalance, isOnChain, isLoading: isAssetsLoading, refresh: refreshAssets } = useOnchainAssets();

  const quickTradeTabs: FluidTabItem[] = [
    { id: "cripto", label: t("trade.tab.cryptoStocks"), icon: ArrowLeftRight },
    { id: "pesquisar", label: t("trade.tab.searchTokens"), icon: Search },
  ];
  
  // Refresh prices on initial load and tab change
  useEffect(() => {
    refreshPrices();
  }, [refreshPrices]);
  
  // Function to open confirmation dialog with trade details
  const handleConfirmTrade = (details: TradeDetails) => {
    // CRITICAL: Bloquear se saldos ainda estão carregando (race condition fix)
    if (isAssetsLoading) {
      toast.info(t("trade.loadingBalances"));
      console.log("⏳ [QUICK TRADE] Blocked - assets still loading");
      return;
    }
    
    // Enhanced debugging for swap operations
    if (details.type === "SWAP") {
      console.log("🔄 [QUICK TRADE] SWAP confirmation details:", {
        from: `${details.fromAmount} ${details.fromCrypto}`,
        to: `${details.toAmount} ${details.toCrypto}`,
        price: details.price,
        isOnChain,
        isAssetsLoading
      });
    }
    
    // CRITICAL: Validar usando saldo ON-CHAIN via getAssetBalance
    const onchainBalance = getAssetBalance(details.fromCrypto);
    
    console.log(`💰 [QUICK TRADE] Balance check: ${details.fromCrypto} - have ${onchainBalance}, need ${details.fromAmount} (on-chain: ${isOnChain})`);
    
    if (onchainBalance < details.fromAmount) {
      toast.error(fillMessage(
        t("trade.err.insufficientHaveNeed"),
        details.fromCrypto,
        onchainBalance.toFixed(6),
        details.fromAmount.toFixed(6),
      ));
      return;
    }
    
    // Bump key BEFORE setting details so the dialog remounts cleanly between trades —
    // prevents stale refs/timers/toast ids from a previous swap leaking into this one.
    setTradeKey(k => k + 1);
    // Dismiss any toasts from a previous operation so they don't pile up.
    toast.dismiss();
    setTradeDetails(details);
    setIsConfirmDialogOpen(true);
  };

  // Function to reset and close the dialog
  const handleCloseDialog = () => {
    setIsConfirmDialogOpen(false);
  };

  // Enhanced function for after trade completion
  const handleTradeComplete = () => {
    setIsConfirmDialogOpen(false);
    
    // Refresh on-chain balances
    refreshAssets();
    
    // Refresh crypto prices to reflect changes
    refreshPrices();
    
    // Force refresh of the SwapPanel components
    setRefreshKey(prev => prev + 1);
    
    // Create a detailed event based on the trade type
    const tradeType = tradeDetails?.type || 'UNKNOWN';
    
    const refreshEvent = new CustomEvent('portfolio-updated', { 
      detail: { 
        timestamp: Date.now(),
        source: `${tradeType.toLowerCase()}-complete`,
        fromCrypto: tradeDetails?.fromCrypto,
        toCrypto: tradeDetails?.toCrypto,
        tradeDetails: tradeDetails
      } 
    });
    window.dispatchEvent(refreshEvent);
    
    console.log(`✅ [QUICK TRADE] ${tradeType} completed, portfolio update dispatched`);
    
    // Add refresh with delay to ensure UI updates
    setTimeout(() => {
      setTradeDetails(null);
      setRefreshKey(prev => prev + 1);
      refreshAssets();
    }, 300);
  };

  return (
    <Card className="w-full min-h-[calc(100dvh-13rem)]">
      <CardContent className="px-4 pb-6 pt-5 sm:p-8">
        <Tabs value={quickTradeTab} onValueChange={setQuickTradeTab} className="w-full">
          <FluidTabs
            label={t("trade.sectionsLabel")}
            tabs={quickTradeTabs}
            value={quickTradeTab}
            className="mb-4"
          />
          <TabsContent value="cripto" className="mt-0">
            <SwapPanel key={`swap-${refreshKey}`} onConfirm={handleConfirmTrade} />
          </TabsContent>
          <TabsContent value="pesquisar" className="mt-0">
            <TokenSearchPanel />
          </TabsContent>
        </Tabs>

      </CardContent>



      {tradeDetails && (
        <TradingConfirmationDialog 
          key={`trade-${tradeKey}`}
          open={isConfirmDialogOpen}
          onClose={handleCloseDialog}
          tradeDetails={tradeDetails}
          onTradeComplete={handleTradeComplete}
        />
      )}
    </Card>
  );
};
