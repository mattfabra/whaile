
import { Card } from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { TradingTab } from "./TradingTab";
import { SwapTab } from "./SwapTab";
import { TradeConfirmDialog } from "./TradeConfirmDialog";
import { TransactionHistory, Transaction } from "../TransactionHistory";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useTradeState } from "@/hooks/trade/useTradeState";
import { useTradeActions } from "@/hooks/trade/useTradeActions";
import { formatDate } from "./utils";
import { Asset } from "@/types/wallet";

interface QuickTradeContentProps {
  transactions: Transaction[];
  assets: Asset[]; // Added assets prop to the interface
}

export const QuickTradeContent: React.FC<QuickTradeContentProps> = ({ transactions, assets }) => {
  const {
    amount,
    setAmount,
    showConfirm,
    setShowConfirm,
    tradeType,
    setTradeType,
    selectedCrypto,
    setSelectedCrypto,
    targetCrypto,
    setTargetCrypto,
    searchQuery,
    setSearchQuery,
    targetSearchQuery,
    setTargetSearchQuery,
    showDropdown,
    setShowDropdown,
    showTargetDropdown,
    setShowTargetDropdown,
    validateTradeState,
  } = useTradeState();

  const { handleSwapDirection, executeTrade } = useTradeActions();
  
  const { prices, isLoading, lastUpdate, refreshPrices } = useCryptoPrices();

  // Helper function to get crypto name
  const getCryptoName = (symbol: string) => {
    return prices.find(c => c.symbol === symbol)?.name || symbol;
  };

  // Get validation state
  const { isValid, error: errorMessage } = validateTradeState(prices);

  // Filtered cryptos for dropdowns
  const filteredCryptos = prices.filter(
    (crypto) => 
      searchQuery === "" || 
      (crypto.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      crypto.symbol.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredTargetCryptos = prices.filter(
    (crypto) => 
      targetSearchQuery === "" || 
      (crypto.name?.toLowerCase().includes(targetSearchQuery.toLowerCase()) || 
      crypto.symbol.toLowerCase().includes(targetSearchQuery.toLowerCase()))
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

  // Handle trade execution
  const handleTrade = () => {
    if (!selectedCrypto || !amount) return;
    
    const numAmount = parseFloat(amount);
    const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    
    if (executeTrade(tradeType, selectedCrypto, targetCrypto, numAmount, selectedPrice, getCryptoName)) {
      setShowConfirm(false);
      setAmount("");
    }
  };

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
              onRefresh={refreshPrices}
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
              handleSwapDirection={() => handleSwapDirection(
                setSelectedCrypto,
                setTargetCrypto,
                setSearchQuery,
                setTargetSearchQuery,
                selectedCrypto,
                targetCrypto,
                searchQuery,
                targetSearchQuery
              )}
              setTradeType={setTradeType}
              setShowConfirm={setShowConfirm}
              prices={prices}
              getCryptoName={getCryptoName}
              lastUpdate={lastUpdate}
              onRefresh={refreshPrices}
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
