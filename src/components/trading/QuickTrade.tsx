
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
  const [refreshKey, setRefreshKey] = useState(0); // Add this to force refresh of child components
  const { prices, refreshPrices } = useCryptoPrices();
  const { assets } = useWallet();
  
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

  // Function that will be executed when trade is completed successfully
  const handleTradeComplete = () => {
    setIsConfirmDialogOpen(false);
    
    // Refresh crypto prices to reflect changes
    refreshPrices();
    
    // Force refresh of the BuySellPanel or SwapPanel components
    setRefreshKey(prev => prev + 1);
    
    // Emit event to tell other components to refresh
    const refreshEvent = new CustomEvent('portfolio-updated', { 
      detail: { timestamp: Date.now() } 
    });
    window.dispatchEvent(refreshEvent);
    
    // Add a small delay to make sure UI updates
    setTimeout(() => {
      // Reset trade details
      setTradeDetails(null);
      
      // Force another refresh of components after a brief delay
      setRefreshKey(prev => prev + 1);
      
      // Dispatch another portfolio update event after a delay
      const delayedRefreshEvent = new CustomEvent('portfolio-updated', { 
        detail: { timestamp: Date.now(), source: 'delayed-refresh' } 
      });
      window.dispatchEvent(delayedRefreshEvent);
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
