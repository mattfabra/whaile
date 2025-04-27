
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BuySellPanel } from "./BuySellPanel";
import { SwapPanel } from "./SwapPanel";
import { TradingConfirmationDialog } from "./TradingConfirmationDialog";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useTradeConfirmation } from "./hooks/useTradeConfirmation";

export const QuickTradeContainer: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"buy-sell" | "swap">("buy-sell");
  const [refreshKey, setRefreshKey] = useState(0);
  const { prices, refreshPrices } = useCryptoPrices();
  
  const handleTradeComplete = () => {
    setRefreshKey(prev => prev + 1);
    refreshPrices();
  };

  const {
    isConfirmDialogOpen,
    tradeDetails,
    handleConfirmTrade,
    handleCloseDialog,
    onTradeComplete
  } = useTradeConfirmation(handleTradeComplete);
  
  useEffect(() => {
    refreshPrices();
  }, [refreshPrices, activeTab]);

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
          onTradeComplete={onTradeComplete}
        />
      )}
    </Card>
  );
};
