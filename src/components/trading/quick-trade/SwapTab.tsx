
import { useState, useRef, useMemo, useEffect } from "react";
import { CryptoDropdown } from "./CryptoDropdown";
import { CryptoDisplay } from "./CryptoDisplay";
import { AmountInput } from "./AmountInput";
import { SwapAction } from "./SwapAction";
import { CryptoPrice } from "@/services/crypto/types";
import { RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/contexts/WalletContext";
import { Card } from "@/components/ui/card";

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
  const [slippage, setSlippage] = useState<number>(1.0); // Default 1% slippage

  // Determine if we're swapping from USDT
  const isSwappingFromUsdt = selectedCrypto.toUpperCase() === "USDT";
  
  // Get the current price of the selected crypto
  const selectedCryptoPrice = useMemo(() => {
    if (!selectedCrypto) return 0;
    return prices.find(c => c.symbol === selectedCrypto)?.price || 0;
  }, [selectedCrypto, prices]);
  
  // Get the current price of the target crypto
  const targetCryptoPrice = useMemo(() => {
    if (!targetCrypto) return 0;
    return prices.find(c => c.symbol === targetCrypto)?.price || 0;
  }, [targetCrypto, prices]);
  
  // Get user's USDT balance
  const usdtBalance = useMemo(() => {
    const usdtAsset = assets.find(asset => asset.symbol.toUpperCase() === "USDT");
    return usdtAsset ? usdtAsset.amount : 0;
  }, [assets]);

  // Update search queries when selected cryptos change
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

  // Handlers for changing the selected cryptocurrencies
  const handleChangeCrypto = () => {
    // Clear the search query to show all options
    setSearchQuery("");
    setShowDropdown(true);
  };

  const handleChangeTargetCrypto = () => {
    // Clear the search query to show all options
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
    
    // Format with more precision for crypto amounts
    return value > 0 ? value.toFixed(6) : null;
  }, [selectedCrypto, targetCrypto, amount, prices]);

  // Calculate the USDT value of the estimated target amount
  const estimatedTargetValue = useMemo(() => {
    if (!targetCrypto || !estimatedTargetAmount) return null;
    
    const targetPrice = prices.find(c => c.symbol === targetCrypto)?.price || 0;
    const numAmount = parseFloat(estimatedTargetAmount);
    
    if (isNaN(numAmount) || targetPrice === 0) return null;
    
    const value = numAmount * targetPrice;
    
    return value > 0 ? value.toLocaleString('en-US', { 
      style: 'currency', 
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2 
    }) : null;
  }, [targetCrypto, estimatedTargetAmount, prices]);

  // Calculate swap fee and slippage
  const swapDetails = useMemo(() => {
    if (!selectedCrypto || !targetCrypto || !amount || !estimatedTargetAmount) {
      return { fee: 0, slippageAmount: 0, netAmount: 0 };
    }
    
    const numAmount = parseFloat(amount);
    const estimatedAmount = parseFloat(estimatedTargetAmount);
    
    if (isNaN(numAmount) || isNaN(estimatedAmount)) {
      return { fee: 0, slippageAmount: 0, netAmount: 0 };
    }
    
    // Calculate fee (0.5% swap fee as an example)
    const fee = 0.005 * estimatedAmount;
    
    // Calculate slippage
    const slippageAmount = (slippage / 100) * estimatedAmount;
    
    // Calculate net amount
    const netAmount = estimatedAmount - fee - slippageAmount;
    
    return {
      fee: fee,
      slippageAmount: slippageAmount,
      netAmount: netAmount
    };
  }, [selectedCrypto, targetCrypto, amount, estimatedTargetAmount, slippage]);

  // Check if user has sufficient balance
  const hasSufficientBalance = useMemo(() => {
    if (!selectedCrypto || !amount) return false;
    
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return false;
    
    if (!userAsset) return false;
    
    return userAsset.amount >= numAmount;
  }, [selectedCrypto, amount, userAsset]);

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
      
      <div className="space-y-3 p-2 rounded-md">
        {/* From Token Section */}
        <div className="space-y-2">
          <div className="text-sm font-medium">From:</div>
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
              placeholder="Select from token"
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
        </div>
        
        {/* Amount Input Section */}
        {selectedCrypto && (
          <AmountInput 
            amount={amount}
            setAmount={setAmount}
            calculatedValue={calculatedValue}
            maxAmount={userAsset?.amount || 0}
            onMaxClick={handleMaxClick}
            selectedCrypto={selectedCrypto}
            tradeType={isSwappingFromUsdt ? "buy" : "swap"}
            usdtBalance={isSwappingFromUsdt ? usdtBalance : undefined}
            usdtSpendAmount={isSwappingFromUsdt ? usdtSpendAmount : undefined}
            setUsdtSpendAmount={isSwappingFromUsdt ? setUsdtSpendAmount : undefined}
            cryptoPrice={selectedCryptoPrice}
          />
        )}
        
        {/* Swap Direction Button */}
        <div className="flex justify-center my-2">
          <Button
            variant="outline"
            size="icon"
            onClick={handleSwapDirection}
            className="rounded-full h-10 w-10 border-dashed border-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 10v12" />
              <path d="M15 4.5v19.5" />
              <path d="m17 7-2-2.5-2 2.5" />
              <path d="m9 17-2 2.5-2-2.5" />
            </svg>
          </Button>
        </div>
        
        {/* To Token Section */}
        <div className="space-y-2">
          <div className="text-sm font-medium">To:</div>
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
              placeholder="Select to token"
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
        </div>
        
        {/* Estimated Amount to Receive with USDT value */}
        {selectedCrypto && targetCrypto && estimatedTargetAmount && (
          <div className="text-sm bg-muted/20 p-3 rounded-md">
            <div className="text-muted-foreground">Valor estimado a receber:</div>
            <div className="font-medium text-foreground text-lg mt-1 flex justify-between items-center">
              <span>{estimatedTargetAmount} {targetCrypto}</span>
              {estimatedTargetValue && (
                <span className="text-sm text-muted-foreground">
                  ≈ {estimatedTargetValue}
                </span>
              )}
            </div>
          </div>
        )}
        
        {/* Swap Preview Card */}
        {selectedCrypto && targetCrypto && amount && estimatedTargetAmount && (
          <Card className="p-3 mt-4 bg-muted/10">
            <h3 className="text-sm font-semibold mb-2">Swap Preview</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Taxa de Swap (0.5%):</span>
                <span>{swapDetails.fee.toFixed(6)} {targetCrypto}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Slippage ({slippage}%):</span>
                <span>{swapDetails.slippageAmount.toFixed(6)} {targetCrypto}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span>Valor líquido após taxas:</span>
                <span>{swapDetails.netAmount.toFixed(6)} {targetCrypto}</span>
              </div>
              <div className="pt-2 text-xs border-t border-border mt-2">
                Você está trocando {amount} {selectedCrypto} por aproximadamente {swapDetails.netAmount.toFixed(6)} {targetCrypto}
              </div>
            </div>
          </Card>
        )}
        
        {/* Error message if insufficient balance */}
        {!hasSufficientBalance && amount && selectedCrypto && (
          <div className="text-destructive text-sm flex items-center gap-2 mt-2">
            <AlertCircle className="h-4 w-4" />
            <span>Saldo insuficiente de {selectedCrypto}</span>
          </div>
        )}
      </div>
      
      {/* Swap Action Button */}
      <SwapAction 
        selectedCrypto={selectedCrypto}
        targetCrypto={targetCrypto}
        amount={amount}
        handleSwap={() => {
          setTradeType("swap");
          setShowConfirm(true);
        }}
        handleSwapDirection={handleSwapDirection}
        disabled={!hasSufficientBalance || !amount || !selectedCrypto || !targetCrypto}
      />
    </div>
  );
};
