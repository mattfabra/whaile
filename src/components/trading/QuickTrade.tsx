
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BuySellPanel } from "./quick-trade/BuySellPanel";
import { SwapPanel } from "./quick-trade/SwapPanel";
import { TradingConfirmationDialog } from "./quick-trade/TradingConfirmationDialog";
import { TradeDetails } from "./types";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { toast } from "sonner";

export const QuickTrade = () => {
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"buy-sell" | "swap">("buy-sell");
  const [tradeDetails, setTradeDetails] = useState<TradeDetails | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const { prices, refreshPrices } = useCryptoPrices();
  const { assets, setAssets } = useWallet();
  
  // Refresh prices on initial load and tab change
  useEffect(() => {
    refreshPrices();
  }, [refreshPrices, activeTab]);
  
  // Function to open confirmation dialog with trade details
  const handleConfirmTrade = (details: TradeDetails) => {
    // Enhanced debugging for swap operations
    if (details.type === "SWAP") {
      console.log("SWAP confirmation details:", {
        from: `${details.fromAmount} ${details.fromCrypto}`,
        to: `${details.toAmount} ${details.toCrypto}`,
        price: details.price,
        fromName: details.fromCryptoName,
        toName: details.toCryptoName
      });
    }
    
    // Validate again before showing dialog
    const fromAsset = assets.find(a => a.symbol.toUpperCase() === details.fromCrypto.toUpperCase());
    
    if (!fromAsset || fromAsset.amount < details.fromAmount) {
      toast.error(`Saldo insuficiente de ${details.fromCrypto}`);
      return;
    }
    
    setTradeDetails(details);
    setIsConfirmDialogOpen(true);
  };

  // Function to reset and close the dialog
  const handleCloseDialog = () => {
    setIsConfirmDialogOpen(false);
  };

  // Enhanced function for after trade completion with more aggressive refresh
  const handleTradeComplete = () => {
    setIsConfirmDialogOpen(false);
    
    // CRITICAL FIX: First clean any dust assets that might remain
    const DUST_THRESHOLD = 0.00001;
    const dustAssets = assets.filter(asset => asset.amount > 0 && asset.amount <= DUST_THRESHOLD);
    
    if (dustAssets.length > 0) {
      console.log("CRITICAL: Removing dust assets after trade:", 
        dustAssets.map(a => `${a.symbol}: ${a.amount}`));
      const cleanedAssets = assets.filter(asset => asset.amount > DUST_THRESHOLD || asset.amount === 0);
      setAssets(cleanedAssets);
    }
    
    // Refresh crypto prices to reflect changes
    refreshPrices();
    
    // Force refresh of the BuySellPanel or SwapPanel components
    setRefreshKey(prev => prev + 1);
    
    // Create a detailed event based on the trade type
    const tradeType = tradeDetails?.type || 'UNKNOWN';
    
    // CRITICAL FIX: For SWAP operations, verify the source asset was removed if needed
    if (tradeType === 'SWAP' && tradeDetails) {
      const { fromCrypto, fromAmount } = tradeDetails;
      const fromAsset = assets.find(a => a.symbol.toUpperCase() === fromCrypto.toUpperCase());
      
      // If we're swapping the entire balance, ensure the asset is gone
      if (fromAsset && Math.abs(fromAsset.amount - fromAmount) < DUST_THRESHOLD) {
        console.log(`CRITICAL: Verifying ${fromCrypto} is removed after full swap`);
        const updatedAssets = assets.filter(a => 
          a.symbol.toUpperCase() !== fromCrypto.toUpperCase() || a.amount > DUST_THRESHOLD
        );
        
        if (updatedAssets.length !== assets.length) {
          console.log(`CRITICAL: Force removing ${fromCrypto} after swap completion`);
          setAssets(updatedAssets);
        }
      }
    }
    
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
    
    console.log(`${tradeType} operation completed, portfolio update dispatched`);
    
    // Add multiple refresh stages with delays to ensure UI updates
    setTimeout(() => {
      // Reset trade details
      setTradeDetails(null);
      
      // Force another refresh of components after a brief delay
      setRefreshKey(prev => prev + 1);
      
      // Dispatch another portfolio update event after initial delay
      const delayedRefreshEvent = new CustomEvent('portfolio-updated', { 
        detail: { timestamp: Date.now(), source: 'delayed-refresh' } 
      });
      window.dispatchEvent(delayedRefreshEvent);
      
      // Add one more refresh with longer delay for slower components
      setTimeout(() => {
        refreshPrices();
        const finalRefreshEvent = new CustomEvent('portfolio-updated', { 
          detail: { timestamp: Date.now(), source: 'final-refresh' } 
        });
        window.dispatchEvent(finalRefreshEvent);
      }, 500);
    }, 300);
  };

  return (
    <Card className="w-full mobile-card">
      <CardHeader className="pb-2 mobile-container">
        <CardTitle className="text-xl font-bold mobile-section-heading">Quick Trade</CardTitle>
      </CardHeader>
      <CardContent className="mobile-container">
        <Tabs
          defaultValue="buy-sell"
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as "buy-sell" | "swap")}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2 mb-4 h-11 md:h-10">
            <TabsTrigger value="buy-sell" className="min-h-[44px] md:min-h-auto text-sm">
              Comprar / Vender
            </TabsTrigger>
            <TabsTrigger value="swap" className="min-h-[44px] md:min-h-auto text-sm">
              Swap
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="buy-sell" className="space-y-4">
            <BuySellPanel key={`buy-sell-${refreshKey}`} onConfirm={handleConfirmTrade} />
          </TabsContent>
          
          <TabsContent value="swap" className="space-y-4">
            <SwapPanel key={`swap-${refreshKey}`} onConfirm={handleConfirmTrade} />
          </TabsContent>
        </Tabs>
      </CardContent>

      {tradeDetails && (
        <TradingConfirmationDialog 
          open={isConfirmDialogOpen}
          onClose={handleCloseDialog}
          tradeDetails={tradeDetails}
          onTradeComplete={handleTradeComplete}
        />
      )}
    </Card>
  );
};
