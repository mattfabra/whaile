
import { useState, useRef, useMemo, useEffect } from "react";
import { CryptoDropdown } from "./CryptoDropdown";
import { CryptoDisplay } from "./CryptoDisplay";
import { AmountInput } from "./AmountInput";
import { SwapAction } from "./SwapAction";
import { CryptoPrice } from "@/services/crypto/types";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/contexts/WalletContext";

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
  const { assets } = useWallet();
  
  // State for USDT spend amount (when source crypto is USDT)
  const [usdtSpendAmount, setUsdtSpendAmount] = useState<string>('');

  // Determine if we're swapping from USDT
  const isSwappingFromUsdt = selectedCrypto.toUpperCase() === "USDT";
  
  // Get the current price of the selected crypto
  const selectedCryptoPrice = useMemo(() => {
    if (!selectedCrypto) return 0;
    return prices.find(c => c.symbol === selectedCrypto)?.price || 0;
  }, [selectedCrypto, prices]);
  
  // Get user's USDT balance
  const usdtBalance = useMemo(() => {
    const usdtAsset = assets.find(asset => asset.symbol.toUpperCase() === "USDT");
    return usdtAsset ? usdtAsset.amount : 0;
  }, [assets]);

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

  // Get user's balance of the selected crypto
  const userAsset = useMemo(() => {
    if (!selectedCrypto) return null;
    return assets.find(asset => asset.symbol.toUpperCase() === selectedCrypto.toUpperCase());
  }, [selectedCrypto, assets]);
  
  // Handle Max button click
  const handleMaxClick = () => {
    if (userAsset && userAsset.amount > 0) {
      // Format to 8 decimal places if needed
      setAmount(userAsset.amount.toString());
    }
  };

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
    // Limpar a consulta de pesquisa para mostrar todas as opções
    setSearchQuery("");
    setShowDropdown(true);
  };

  const handleChangeTargetCrypto = () => {
    // Limpar a consulta de pesquisa para mostrar todas as opções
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

      <SwapAction 
        selectedCrypto={selectedCrypto}
        targetCrypto={targetCrypto}
        amount={amount}
        handleSwap={() => {
          setTradeType("swap");
          setShowConfirm(true);
        }}
        handleSwapDirection={handleSwapDirection}
      />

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

      <AmountInput 
        amount={amount}
        setAmount={setAmount}
        calculatedValue={calculatedValue}
        estimatedTargetAmount={estimatedTargetAmount}
        targetCrypto={targetCrypto}
        maxAmount={userAsset?.amount || 0}
        onMaxClick={handleMaxClick}
        selectedCrypto={selectedCrypto}
        tradeType={isSwappingFromUsdt ? "buy" : "swap"}
        usdtBalance={isSwappingFromUsdt ? usdtBalance : undefined}
        usdtSpendAmount={isSwappingFromUsdt ? usdtSpendAmount : undefined}
        setUsdtSpendAmount={isSwappingFromUsdt ? setUsdtSpendAmount : undefined}
        cryptoPrice={selectedCryptoPrice}
      />
    </div>
  );
};
