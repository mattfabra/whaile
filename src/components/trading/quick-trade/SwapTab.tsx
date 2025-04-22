
import { useRef } from "react";
import { AlertCircle, ArrowDownUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SwapAction } from "./SwapAction";
import { useSwapState } from "@/hooks/trade/useSwapState";
import { SwapHeader } from "./swap/SwapHeader";
import { SwapInput } from "./swap/SwapInput";
import { SwapDetails } from "./swap/SwapDetails";
import type { CryptoPrice } from "@/services/crypto/types";

interface SwapTabProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  targetSearchQuery: string;
  setTargetSearchQuery: (query: string) => void;
  showDropdown: boolean;
  setShowDropdown: (show: boolean) => void;
  showTargetDropdown: boolean;
  setShowTargetDropdown: (show: boolean) => void;
  filteredCryptos: CryptoPrice[];
  filteredTargetCryptos: CryptoPrice[];
  isLoading: boolean;
  selectedCrypto: string;
  setSelectedCrypto: (symbol: string) => void;
  targetCrypto: string;
  setTargetCrypto: (symbol: string) => void;
  amount: string;
  setAmount: (amount: string) => void;
  handleSwapDirection: () => void;
  setTradeType: (type: "buy" | "sell" | "swap") => void;
  setShowConfirm: (show: boolean) => void;
  prices: CryptoPrice[];
  getCryptoName: (symbol: string) => string;
  lastUpdate?: Date;
  onRefresh?: () => void;
}

export const SwapTab = ({
  searchQuery,
  setSearchQuery,
  targetSearchQuery,
  setTargetSearchQuery,
  showDropdown,
  setShowDropdown,
  showTargetDropdown,
  setShowTargetDropdown,
  filteredCryptos,
  filteredTargetCryptos,
  isLoading,
  selectedCrypto,
  setSelectedCrypto,
  targetCrypto,
  setTargetCrypto,
  amount,
  setAmount,
  handleSwapDirection,
  setTradeType,
  setShowConfirm,
  prices,
  getCryptoName,
  lastUpdate,
  onRefresh
}: SwapTabProps) => {
  const fromDropdownRef = useRef<HTMLDivElement>(null);
  const toDropdownRef = useRef<HTMLDivElement>(null);

  const {
    userAsset,
    calculatedValue,
    estimatedTargetAmount,
    estimatedTargetValue,
    swapDetails,
    hasSufficientBalance
  } = useSwapState(selectedCrypto, targetCrypto, amount, prices);

  const handleMaxClick = () => {
    if (userAsset && userAsset.amount > 0) {
      setAmount(userAsset.amount.toString());
    }
  };

  const handleChangeCrypto = () => {
    setSearchQuery("");
    setShowDropdown(true);
  };

  const handleChangeTargetCrypto = () => {
    setTargetSearchQuery("");
    setShowTargetDropdown(true);
  };

  // Function to handle swap confirmation
  const handleSwapConfirm = () => {
    // Set trade type to swap
    setTradeType("swap");
    
    // Remove old confirmation data if any exists
    localStorage.removeItem('portfolio_chart_data');
    localStorage.removeItem('portfolio_chart_timestamp');
    localStorage.removeItem('portfolio_transaction_digest');
    
    // Open the confirmation dialog
    setShowConfirm(true);
  };

  return (
    <div className="space-y-4">
      <SwapHeader lastUpdate={lastUpdate} onRefresh={onRefresh} />
      
      <div className="space-y-6">
        <SwapInput
          label="You send"
          showDropdown={showDropdown}
          setShowDropdown={setShowDropdown}
          dropdownRef={fromDropdownRef}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isLoading={isLoading}
          filteredCryptos={filteredCryptos}
          selectedCrypto={selectedCrypto}
          getCryptoName={getCryptoName}
          prices={prices}
          onSelectCrypto={setSelectedCrypto}
          onChangeClick={handleChangeCrypto}
          amount={amount}
          onAmountChange={setAmount}
          calculatedValue={calculatedValue}
          showMaxButton={true}
          onMaxClick={handleMaxClick}
          lastUpdate={lastUpdate}
        />
        
        <div className="flex justify-center relative z-10">
          <Button
            variant="outline"
            size="icon"
            onClick={handleSwapDirection}
            className="relative h-10 w-10 rounded-full border border-primary/40 bg-background hover:bg-accent shadow-md transition-all duration-300"
          >
            <ArrowDownUp className="h-5 w-5 text-primary" />
          </Button>
        </div>
        
        <SwapInput
          label="You receive"
          showDropdown={showTargetDropdown}
          setShowDropdown={setShowTargetDropdown}
          dropdownRef={toDropdownRef}
          searchQuery={targetSearchQuery}
          setSearchQuery={setTargetSearchQuery}
          isLoading={isLoading}
          filteredCryptos={filteredTargetCryptos}
          selectedCrypto={targetCrypto}
          getCryptoName={getCryptoName}
          prices={prices}
          onSelectCrypto={setTargetCrypto}
          onChangeClick={handleChangeTargetCrypto}
          amount={estimatedTargetAmount || ""}
          onAmountChange={() => {}}
          calculatedValue={estimatedTargetValue}
          lastUpdate={lastUpdate}
          readOnly={true}
        />
        
        {selectedCrypto && targetCrypto && amount && estimatedTargetAmount && (
          <SwapDetails
            selectedCrypto={selectedCrypto}
            targetCrypto={targetCrypto}
            amount={amount}
            estimatedTargetAmount={estimatedTargetAmount}
            swapDetails={swapDetails}
            slippage={1.0}
          />
        )}
        
        {!hasSufficientBalance && amount && selectedCrypto && (
          <div className="text-destructive text-sm flex items-center gap-2 mt-2">
            <AlertCircle className="h-4 w-4" />
            <span>Insufficient {selectedCrypto} balance</span>
          </div>
        )}
      </div>
      
      <div className="pt-4 mt-2">
        <SwapAction 
          selectedCrypto={selectedCrypto}
          targetCrypto={targetCrypto}
          amount={amount}
          handleSwap={handleSwapConfirm}
          handleSwapDirection={handleSwapDirection}
          disabled={!hasSufficientBalance || !amount || !selectedCrypto || !targetCrypto}
        />
      </div>
    </div>
  );
};
