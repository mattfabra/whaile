
import { Card } from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useState, useEffect, useMemo, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useWallet } from "@/contexts/WalletContext";
import { TradingTab } from "./quick-trade/TradingTab";
import { SwapTab } from "./quick-trade/SwapTab";
import { TradeConfirmDialog } from "./quick-trade/TradeConfirmDialog";
import { formatDate, validateTransaction, getErrorMessage } from "./quick-trade/utils";
import { TransactionHistory, useTransactionHistory } from "./TransactionHistory";

export const QuickTrade = () => {
  const [amount, setAmount] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [tradeType, setTradeType] = useState<"buy" | "sell" | "swap">("buy");
  const [selectedCrypto, setSelectedCrypto] = useState("");
  const [targetCrypto, setTargetCrypto] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [targetSearchQuery, setTargetSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [showTargetDropdown, setShowTargetDropdown] = useState(false);
  const { toast } = useToast();
  const { prices, isLoading, lastUpdate, refreshPrices } = useCryptoPrices();
  const { buyAsset, sellAsset, assets, balance } = useWallet();
  const { transactions, addTransaction } = useTransactionHistory();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const targetDropdownRef = useRef<HTMLDivElement>(null);

  // Safer filtering with useMemo for performance
  const filteredCryptos = useMemo(() => 
    prices.filter(
      (crypto) => 
        searchQuery === "" || 
        (crypto.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
        crypto.symbol.toLowerCase().includes(searchQuery.toLowerCase()))
    ),
    [prices, searchQuery]
  );

  const filteredTargetCryptos = useMemo(() => 
    prices.filter(
      (crypto) => 
        targetSearchQuery === "" || 
        (crypto.name?.toLowerCase().includes(targetSearchQuery.toLowerCase()) || 
        crypto.symbol.toLowerCase().includes(targetSearchQuery.toLowerCase()))
    ),
    [prices, targetSearchQuery]
  );

  // Direct selection handlers
  const handleSelectCrypto = (symbol: string) => {
    console.log("Selected crypto:", symbol);
    setSelectedCrypto(symbol);
    setShowDropdown(false);
  };

  const handleSelectTargetCrypto = (symbol: string) => {
    console.log("Selected target crypto:", symbol);
    setTargetCrypto(symbol);
    setShowTargetDropdown(false);
  };

  // Manual refresh handler
  const handleManualRefresh = () => {
    refreshPrices();
    toast({
      title: "Prices Updated",
      description: "Cryptocurrency prices have been refreshed",
    });
  };

  // Function to force portfolio refresh
  const forcePortfolioRefresh = () => {
    // Clear chart caches to force refresh
    localStorage.removeItem('portfolio_chart_data');
    localStorage.removeItem('portfolio_chart_timestamp');
    localStorage.removeItem('portfolio_transaction_digest');
  };

  // Clean, memoized trade handler
  const handleTrade = () => {
    if (!selectedCrypto || !amount) return;
    
    const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    const numAmount = parseFloat(amount);
    
    try {
      if (tradeType === "swap" && targetCrypto) {
        // Handle swap
        const targetPrice = prices.find(c => c.symbol === targetCrypto)?.price || 0;
        
        // First sell the selected crypto
        sellAsset(selectedCrypto, numAmount, selectedPrice);
        
        // Then buy the target crypto with equivalent value
        const valueToSwap = numAmount * selectedPrice;
        const amountToBuy = valueToSwap / targetPrice;
        
        const targetCryptoName = getCryptoName(targetCrypto);
        
        buyAsset(targetCrypto, targetCryptoName, amountToBuy, targetPrice);
        
        // Add to transaction history
        addTransaction({
          type: 'swap',
          symbol: selectedCrypto,
          targetSymbol: targetCrypto,
          amount: numAmount,
          price: selectedPrice
        });
        
        toast({
          title: "Swap Successful",
          description: `Successfully swapped ${numAmount} ${selectedCrypto} to ${amountToBuy.toFixed(6)} ${targetCrypto}`,
        });
      } else if (tradeType === "buy") {
        // Handle buy
        const cryptoName = getCryptoName(selectedCrypto);
        
        buyAsset(
          selectedCrypto, 
          cryptoName, 
          numAmount, 
          selectedPrice
        );
        
        // Add to transaction history
        addTransaction({
          type: 'buy',
          symbol: selectedCrypto,
          amount: numAmount,
          price: selectedPrice
        });
        
        toast({
          title: "Purchase Successful",
          description: `Successfully bought ${numAmount} ${selectedCrypto}`,
        });
      } else if (tradeType === "sell") {
        // Handle sell
        sellAsset(selectedCrypto, numAmount, selectedPrice);
        
        // Add to transaction history
        addTransaction({
          type: 'sell',
          symbol: selectedCrypto,
          amount: numAmount,
          price: selectedPrice
        });
        
        toast({
          title: "Sale Successful",
          description: `Successfully sold ${numAmount} ${selectedCrypto}`,
        });
      }
      
      // Force portfolio refresh after any successful trade
      forcePortfolioRefresh();
      
      setShowConfirm(false);
      setAmount("");
    } catch (error) {
      toast({
        title: "Transaction Failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive"
      });
    }
  };

  const handleSwapDirection = () => {
    // Swap the selected tokens
    const tempCrypto = selectedCrypto;
    setSelectedCrypto(targetCrypto);
    setTargetCrypto(tempCrypto);
    
    // Also swap the search queries
    const tempQuery = searchQuery;
    setSearchQuery(targetSearchQuery);
    setTargetSearchQuery(tempQuery);
  };

  // Safe helper function to get crypto name
  const getCryptoName = (symbol: string) => {
    return prices.find(c => c.symbol === symbol)?.name || symbol;
  };

  const isValid = validateTransaction(
    selectedCrypto,
    amount,
    tradeType,
    targetCrypto,
    balance,
    assets,
    prices
  );
  
  const errorMessage = getErrorMessage(
    selectedCrypto,
    amount,
    tradeType,
    targetCrypto,
    balance,
    assets,
    prices
  );

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <Tabs defaultValue="trade" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="trade">Quick Trade</TabsTrigger>
            <TabsTrigger value="swap">Swap</TabsTrigger>
          </TabsList>

          <TabsContent value="trade">
            <TradingTab 
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              showDropdown={showDropdown}
              setShowDropdown={setShowDropdown}
              filteredCryptos={filteredCryptos}
              isLoading={isLoading}
              selectedCrypto={selectedCrypto}
              setSelectedCrypto={handleSelectCrypto}
              amount={amount}
              setAmount={setAmount}
              setTradeType={setTradeType}
              setShowConfirm={setShowConfirm}
              prices={prices}
              getCryptoName={getCryptoName}
              lastUpdate={lastUpdate}
              onRefresh={handleManualRefresh}
            />
          </TabsContent>

          <TabsContent value="swap">
            <SwapTab 
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              targetSearchQuery={targetSearchQuery}
              setTargetSearchQuery={setTargetSearchQuery}
              showDropdown={showDropdown}
              setShowDropdown={setShowDropdown}
              showTargetDropdown={showTargetDropdown}
              setShowTargetDropdown={setShowTargetDropdown}
              filteredCryptos={filteredCryptos}
              filteredTargetCryptos={filteredTargetCryptos}
              isLoading={isLoading}
              selectedCrypto={selectedCrypto}
              setSelectedCrypto={handleSelectCrypto}
              targetCrypto={targetCrypto}
              setTargetCrypto={handleSelectTargetCrypto}
              amount={amount}
              setAmount={setAmount}
              handleSwapDirection={handleSwapDirection}
              setTradeType={setTradeType}
              setShowConfirm={setShowConfirm}
              prices={prices}
              getCryptoName={getCryptoName}
              lastUpdate={lastUpdate}
              onRefresh={handleManualRefresh}
            />
          </TabsContent>
        </Tabs>

        <TradeConfirmDialog 
          showConfirm={showConfirm}
          setShowConfirm={setShowConfirm}
          tradeType={tradeType}
          selectedCrypto={selectedCrypto}
          targetCrypto={targetCrypto}
          amount={amount}
          prices={prices}
          formatDate={formatDate}
          isValid={isValid}
          errorMessage={errorMessage}
          handleTrade={handleTrade}
        />
      </Card>
      
      <TransactionHistory transactions={transactions} />
    </div>
  );
};
