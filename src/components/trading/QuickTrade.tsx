
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { useState, useEffect, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useWallet } from "@/contexts/WalletContext";
import { TradingTab } from "./quick-trade/TradingTab";
import { SwapTab } from "./quick-trade/SwapTab";
import { TradeConfirmDialog } from "./quick-trade/TradeConfirmDialog";
import { formatDate, validateTransaction, getErrorMessage } from "./quick-trade/utils";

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
  const { prices, isLoading } = useCryptoPrices();
  const { buyAsset, sellAsset, assets, balance } = useWallet();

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

  // Handle clicks outside dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Fix: Ensure event.target is a Node before using contains
      if (!(event.target instanceof Node)) return;
      
      const dropdownElements = document.querySelectorAll('[data-dropdown-ref]');
      let clickedInside = false;
      
      dropdownElements.forEach(element => {
        if (element.contains(event.target as Node)) {
          clickedInside = true;
        }
      });
      
      if (!clickedInside) {
        setShowDropdown(false);
        setShowTargetDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Clean, memoized trade handler
  const handleTrade = () => {
    if (!selectedCrypto || !amount) return;
    
    const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    const numAmount = parseFloat(amount);
    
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
      
      toast({
        title: "Purchase Successful",
        description: `Successfully bought ${numAmount} ${selectedCrypto}`,
      });
    } else if (tradeType === "sell") {
      // Handle sell
      sellAsset(selectedCrypto, numAmount, selectedPrice);
      
      toast({
        title: "Sale Successful",
        description: `Successfully sold ${numAmount} ${selectedCrypto}`,
      });
    }
    
    setShowConfirm(false);
    setAmount("");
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
            setSelectedCrypto={setSelectedCrypto}
            amount={amount}
            setAmount={setAmount}
            setTradeType={setTradeType}
            setShowConfirm={setShowConfirm}
            prices={prices}
            getCryptoName={getCryptoName}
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
            setSelectedCrypto={setSelectedCrypto}
            targetCrypto={targetCrypto}
            setTargetCrypto={setTargetCrypto}
            amount={amount}
            setAmount={setAmount}
            handleSwapDirection={handleSwapDirection}
            setTradeType={setTradeType}
            setShowConfirm={setShowConfirm}
            prices={prices}
            getCryptoName={getCryptoName}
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
  );
};
