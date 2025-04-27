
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
import { DUST_THRESHOLD } from "@/constants/wallet";

export const QuickTrade = () => {
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"buy-sell" | "swap">("buy-sell");
  const [tradeDetails, setTradeDetails] = useState<TradeDetails | null>(null);
  const [refreshKey, setRefreshKey] = useState(0); // Add this to force refresh of child components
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
    
    // CRITICAL FIX: For SWAP operations, verify both that source asset was removed and target asset was added
    if (tradeType === 'SWAP' && tradeDetails) {
      const { fromCrypto, fromAmount, toCrypto, toAmount } = tradeDetails;
      
      // Check if source asset was properly removed/updated
      const fromAsset = assets.find(a => a.symbol.toUpperCase() === fromCrypto.toUpperCase());
      const toAsset = assets.find(a => a.symbol.toUpperCase() === toCrypto.toUpperCase());
      
      console.log("SWAP VERIFICATION CHECK:", {
        fromAssetExists: !!fromAsset,
        fromAmount: fromAsset?.amount,
        toAssetExists: !!toAsset,
        toAmount: toAsset?.amount,
        expectedToAmount: toAmount
      });
      
      // If source asset shouldn't exist but still does, remove it
      if (Math.abs(fromAmount - (fromAsset?.amount || 0)) < DUST_THRESHOLD && fromAsset) {
        console.log(`CRITICAL: Removing ${fromCrypto} completely as it should be fully swapped`);
        
        // Remove the source asset completely
        const filteredAssets = assets.filter(
          a => a.symbol.toUpperCase() !== fromCrypto.toUpperCase()
        );
        
        setAssets(filteredAssets);
        
        // Dispatch an event to ensure portfolio updates
        const removalEvent = new CustomEvent('portfolio-emergency-update', {
          detail: { 
            source: 'swap-forced-removal',
            removedAsset: fromCrypto,
            timestamp: Date.now()
          }
        });
        window.dispatchEvent(removalEvent);
      }
      
      // If destination asset is missing, attempt emergency addition
      if (!toAsset && tradeDetails.toCryptoName) {
        console.log(`CRITICAL RECOVERY: Destination asset ${toCrypto} missing! Attempting emergency addition`);
        
        // Get the most updated asset list
        const currentAssets = [...assets];
        
        // Attempt to get price info for proper valuation
        const toCryptoInfo = prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase());
        const toCryptoPrice = toCryptoInfo?.price || 1;
        const usdValue = toAmount * toCryptoPrice;
        
        // Add the missing asset
        currentAssets.push({
          symbol: toCrypto,
          name: tradeDetails.toCryptoName,
          amount: toAmount,
          value: usdValue
        });
        
        // Update the assets list with the recovery fix
        setAssets(currentAssets);
        
        console.log(`CRITICAL RECOVERY: Added missing ${toCrypto} with amount ${toAmount}`);
        
        // Dispatch recovery event
        const recoveryEvent = new CustomEvent('portfolio-emergency-update', {
          detail: {
            source: 'swap-recovery',
            symbol: toCrypto,
            amount: toAmount,
            timestamp: Date.now()
          }
        });
        window.dispatchEvent(recoveryEvent);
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
    <Card className="w-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-xl font-bold">Quick Trade</CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs
          defaultValue="buy-sell"
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as "buy-sell" | "swap")}
          className="w-full"
        >
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="buy-sell">Comprar / Vender</TabsTrigger>
            <TabsTrigger value="swap">Swap</TabsTrigger>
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
