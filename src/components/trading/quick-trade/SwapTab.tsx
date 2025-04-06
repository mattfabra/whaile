
import { useState, useRef, useMemo, useEffect } from "react";
import { CryptoDropdown } from "./CryptoDropdown";
import { CryptoDisplay } from "./CryptoDisplay";
import { AmountInput } from "./AmountInput";
import { SwapAction } from "./SwapAction";
import { CryptoPrice } from "@/services/crypto/types";
import { RefreshCw, ArrowDownUp } from "lucide-react";
import { Button } from "@/components/ui/button";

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

export const SwapTab: React.FC<SwapTabProps> = ({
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
}) => {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const targetDropdownRef = useRef<HTMLDivElement>(null);

  // Atualizar consultas de pesquisa quando os criptos selecionados mudam
  useEffect(() => {
    if (selectedCrypto) {
      setSearchQuery(selectedCrypto);
    }
  }, [selectedCrypto, setSearchQuery]);

  useEffect(() => {
    if (targetCrypto) {
      setTargetSearchQuery(targetCrypto);
    }
  }, [targetCrypto, setTargetSearchQuery]);

  const handleSelectCrypto = (symbol: string) => {
    setSelectedCrypto(symbol);
    setShowDropdown(false);
  };

  const handleSelectTargetCrypto = (symbol: string) => {
    setTargetCrypto(symbol);
    setShowTargetDropdown(false);
  };

  // Manipuladores para permitir a alteração das criptomoedas selecionadas
  const handleChangeCrypto = () => {
    setSearchQuery("");
    setShowDropdown(true);
  };

  const handleChangeTargetCrypto = () => {
    setTargetSearchQuery("");
    setShowTargetDropdown(true);
  };

  const calculatedValue = useMemo(() => {
    if (!selectedCrypto || !amount || isNaN(parseFloat(amount))) return null;
    
    const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    const numAmount = parseFloat(amount);
    const value = numAmount * selectedPrice;
    
    return value > 0 ? value.toLocaleString('en-US', { 
      style: 'currency', 
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2 
    }) : null;
  }, [selectedCrypto, amount, prices]);

  const estimatedTargetAmount = useMemo(() => {
    if (!selectedCrypto || !targetCrypto || !amount || isNaN(parseFloat(amount))) return null;
    
    const sourcePrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    const targetPrice = prices.find(c => c.symbol === targetCrypto)?.price || 0;
    
    if (targetPrice === 0) return null;
    
    const numAmount = parseFloat(amount);
    const value = numAmount * sourcePrice / targetPrice;
    
    return value > 0 ? value.toFixed(6) : null;
  }, [selectedCrypto, targetCrypto, amount, prices]);

  // Fee calculation - generally DEX charge 0.1% to 0.3%
  const swapFee = useMemo(() => {
    if (!amount || isNaN(parseFloat(amount))) return null;
    
    const numAmount = parseFloat(amount);
    // Assuming 0.25% fee
    const feeAmount = numAmount * 0.0025;
    
    return feeAmount > 0 ? feeAmount.toFixed(6) : null;
  }, [amount]);

  const handleSwap = () => {
    if (!selectedCrypto || !targetCrypto || !amount) return;
    setTradeType("swap");
    setShowConfirm(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="text-sm text-muted-foreground">
          {lastUpdate && `Last update: ${lastUpdate.toLocaleTimeString()}`}
        </div>
        {onRefresh && (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onRefresh}
            className="h-8 px-2"
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            <span className="text-xs">Refresh</span>
          </Button>
        )}
      </div>
      
      {/* From Token Selection */}
      {showDropdown ? (
        <CryptoDropdown
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          showDropdown={showDropdown}
          setShowDropdown={setShowDropdown}
          dropdownRef={dropdownRef}
          isLoading={isLoading}
          filteredCryptos={filteredCryptos}
          onSelectCrypto={handleSelectCrypto}
          placeholder="From (Token)"
          lastUpdate={lastUpdate}
        />
      ) : (
        <CryptoDisplay 
          selectedCrypto={selectedCrypto}
          getCryptoName={getCryptoName}
          prices={prices}
          placeholderText="Select from token"
          onChangeClick={handleChangeCrypto}
          lastUpdate={lastUpdate}
        />
      )}

      {/* Swap Direction Button */}
      <div className="flex justify-center">
        <Button 
          variant="outline" 
          size="icon" 
          className="rounded-full h-10 w-10 bg-blue-100 hover:bg-blue-200 border-blue-300 transition-all transform hover:scale-110"
          onClick={handleSwapDirection}
        >
          <ArrowDownUp className="h-5 w-5 text-blue-600" />
        </Button>
      </div>
      
      {/* To Token Selection */}
      {showTargetDropdown ? (
        <CryptoDropdown
          searchQuery={targetSearchQuery}
          setSearchQuery={setTargetSearchQuery}
          showDropdown={showTargetDropdown}
          setShowDropdown={setShowTargetDropdown}
          dropdownRef={targetDropdownRef}
          isLoading={isLoading}
          filteredCryptos={filteredTargetCryptos}
          onSelectCrypto={handleSelectTargetCrypto}
          placeholder="To (Token)"
          lastUpdate={lastUpdate}
        />
      ) : (
        <CryptoDisplay 
          selectedCrypto={targetCrypto}
          getCryptoName={getCryptoName}
          prices={prices}
          placeholderText="Select to token"
          onChangeClick={handleChangeTargetCrypto}
          lastUpdate={lastUpdate}
        />
      )}

      {/* Amount Input */}
      <AmountInput 
        amount={amount}
        setAmount={setAmount}
        calculatedValue={calculatedValue}
        placeholder="Digite quanto deseja trocar"
      />
      
      {/* Swap Button */}
      <Button 
        className="w-full"
        onClick={handleSwap}
        disabled={!selectedCrypto || !targetCrypto || !amount || amount === "0"}
      >
        Swap Tokens
      </Button>
      
      {/* Swap Estimation and Fee */}
      {estimatedTargetAmount && targetCrypto && (
        <div className="text-sm text-muted-foreground bg-muted/20 p-3 rounded-md space-y-2 border border-muted-foreground/10">
          <div className="flex justify-between">
            <span>Você receberá aproximadamente:</span>
            <span className="font-medium text-foreground">
              {estimatedTargetAmount} {targetCrypto}
            </span>
          </div>
          {swapFee && selectedCrypto && (
            <div className="flex justify-between">
              <span>Taxa de swap (0.25%):</span>
              <span className="font-medium text-foreground">
                {swapFee} {selectedCrypto}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
