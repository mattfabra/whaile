
import { useState, useRef, useMemo, useEffect } from "react";
import { CryptoDropdown } from "./CryptoDropdown";
import { CryptoDisplay } from "./CryptoDisplay";
import { SwapAction } from "./SwapAction";
import { CryptoPrice } from "@/services/crypto/types";
import { RefreshCw, ArrowDownUp, AlertCircle } from "lucide-react";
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
  const { assets } = useWallet();
  const [slippage, setSlippage] = useState<number>(1.0);
  const fromDropdownRef = useRef<HTMLDivElement>(null);
  const toDropdownRef = useRef<HTMLDivElement>(null);

  // Find user's asset for the selected crypto
  const userAsset = useMemo(() => {
    if (!selectedCrypto) return null;
    return assets.find(asset => asset.symbol.toUpperCase() === selectedCrypto.toUpperCase());
  }, [selectedCrypto, assets]);
  
  // Calculate prices
  const selectedCryptoPrice = useMemo(() => {
    if (!selectedCrypto) return 0;
    const price = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    return price;
  }, [selectedCrypto, prices]);
  
  const targetCryptoPrice = useMemo(() => {
    if (!targetCrypto) return 0;
    const price = prices.find(c => c.symbol === targetCrypto)?.price || 0;
    return price;
  }, [targetCrypto, prices]);

  // Sync crypto selection with search queries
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

  // Handler for MAX button
  const handleMaxClick = () => {
    if (userAsset && userAsset.amount > 0) {
      setAmount(userAsset.amount.toString());
    }
  };

  // Handlers for crypto selection
  const handleSelectCrypto = (symbol: string) => {
    setSelectedCrypto(symbol);
    setShowDropdown(false);
  };

  const handleSelectTargetCrypto = (symbol: string) => {
    setTargetCrypto(symbol);
    setShowTargetDropdown(false);
  };

  const handleChangeCrypto = () => {
    setSearchQuery("");
    setShowDropdown(true);
  };

  const handleChangeTargetCrypto = () => {
    setTargetSearchQuery("");
    setShowTargetDropdown(true);
  };

  // Calculate values for display
  const calculatedValue = useMemo(() => {
    if (!selectedCrypto || !amount || isNaN(parseFloat(amount))) return null;
    
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return null;
    
    const value = numAmount * selectedCryptoPrice;
    
    return value > 0 ? value.toLocaleString('en-US', { 
      style: 'currency', 
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2 
    }) : null;
  }, [selectedCrypto, amount, selectedCryptoPrice]);

  // Calculate estimated target amount
  const estimatedTargetAmount = useMemo(() => {
    if (!selectedCrypto || !targetCrypto || !amount || isNaN(parseFloat(amount))) return null;
    
    if (targetCryptoPrice === 0) return null;
    
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return null;
    
    const value = numAmount * selectedCryptoPrice / targetCryptoPrice;
    
    return value > 0 ? value.toFixed(6) : null;
  }, [selectedCrypto, targetCrypto, amount, selectedCryptoPrice, targetCryptoPrice]);

  // Calculate estimated value in USD
  const estimatedTargetValue = useMemo(() => {
    if (!targetCrypto || !estimatedTargetAmount) return null;
    
    const numAmount = parseFloat(estimatedTargetAmount);
    if (isNaN(numAmount) || targetCryptoPrice === 0) return null;
    
    const value = numAmount * targetCryptoPrice;
    
    return value > 0 ? value.toLocaleString('en-US', { 
      style: 'currency', 
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2 
    }) : null;
  }, [targetCrypto, estimatedTargetAmount, targetCryptoPrice]);

  // Calculate swap details
  const swapDetails = useMemo(() => {
    if (!selectedCrypto || !targetCrypto || !amount || !estimatedTargetAmount) {
      return { fee: 0, slippageAmount: 0, netAmount: 0 };
    }
    
    const numAmount = parseFloat(amount);
    const estimatedAmount = parseFloat(estimatedTargetAmount);
    
    if (isNaN(numAmount) || isNaN(estimatedAmount)) {
      return { fee: 0, slippageAmount: 0, netAmount: 0 };
    }
    
    const fee = 0.005 * estimatedAmount; // 0.5% fee
    const slippageAmount = (slippage / 100) * estimatedAmount;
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
      {/* Header with refresh button */}
      <div className="flex justify-between items-center">
        <div className="text-sm text-muted-foreground">
          {lastUpdate && `Última atualização: ${lastUpdate.toLocaleTimeString()}`}
        </div>
        {onRefresh && (
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={onRefresh}
            className="h-8 px-2"
          >
            <RefreshCw className="h-4 w-4 mr-1" />
            <span className="text-xs">Atualizar</span>
          </Button>
        )}
      </div>
      
      {/* Swap interface - Redesigned for better UX */}
      <div className="space-y-6">
        {/* "You send" section */}
        <div className="p-4 border border-border rounded-lg bg-card shadow-sm relative">
          <div className="mb-2 text-sm font-medium text-muted-foreground">Você envia</div>
          
          <div className="flex items-center justify-between mb-2">
            <div className="w-3/4">
              {showDropdown ? (
                <div className="relative z-50">
                  <CryptoDropdown
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    showDropdown={showDropdown}
                    setShowDropdown={setShowDropdown}
                    dropdownRef={fromDropdownRef}
                    isLoading={isLoading}
                    filteredCryptos={filteredCryptos}
                    onSelectCrypto={handleSelectCrypto}
                    placeholder="Selecione a moeda"
                    lastUpdate={lastUpdate}
                  />
                </div>
              ) : (
                <CryptoDisplay 
                  selectedCrypto={selectedCrypto}
                  getCryptoName={getCryptoName}
                  prices={prices}
                  placeholderText="Selecione a moeda"
                  onChangeClick={handleChangeCrypto}
                  lastUpdate={lastUpdate}
                />
              )}
            </div>
            
            {userAsset && userAsset.amount > 0 && (
              <Button 
                onClick={handleMaxClick}
                variant="outline" 
                size="sm"
                className="h-8 px-2 ml-2 text-xs"
              >
                MAX
              </Button>
            )}
          </div>
          
          <div className="relative mt-2">
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full p-2 text-xl font-medium bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="0.00"
              min="0"
              step="any"
            />
            {calculatedValue && (
              <div className="text-xs text-muted-foreground mt-1 text-right">
                ≈ {calculatedValue}
              </div>
            )}
          </div>
        </div>
        
        {/* Swap direction button */}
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
        
        {/* "You receive" section */}
        <div className="p-4 border border-border rounded-lg bg-card shadow-sm relative">
          <div className="mb-2 text-sm font-medium text-muted-foreground">Você recebe</div>
          
          <div className="flex items-center justify-between mb-2">
            <div className="w-full">
              {showTargetDropdown ? (
                <div className="relative z-40">
                  <CryptoDropdown
                    searchQuery={targetSearchQuery}
                    setSearchQuery={setTargetSearchQuery}
                    showDropdown={showTargetDropdown}
                    setShowDropdown={setShowTargetDropdown}
                    dropdownRef={toDropdownRef}
                    isLoading={isLoading}
                    filteredCryptos={filteredTargetCryptos}
                    onSelectCrypto={handleSelectTargetCrypto}
                    placeholder="Selecione a moeda"
                    lastUpdate={lastUpdate}
                  />
                </div>
              ) : (
                <CryptoDisplay 
                  selectedCrypto={targetCrypto}
                  getCryptoName={getCryptoName}
                  prices={prices}
                  placeholderText="Selecione a moeda"
                  onChangeClick={handleChangeTargetCrypto}
                  lastUpdate={lastUpdate}
                />
              )}
            </div>
          </div>
          
          {selectedCrypto && targetCrypto && estimatedTargetAmount && (
            <div className="mt-2 p-3 bg-accent/20 rounded-md">
              <div className="text-xl font-medium text-foreground">
                {estimatedTargetAmount} {targetCrypto}
              </div>
              {estimatedTargetValue && (
                <div className="text-xs text-muted-foreground mt-1 text-right">
                  ≈ {estimatedTargetValue}
                </div>
              )}
            </div>
          )}
        </div>
        
        {/* Swap details */}
        {selectedCrypto && targetCrypto && amount && estimatedTargetAmount && (
          <Card className="p-3 mt-2 bg-muted/5 border border-border">
            <h3 className="text-sm font-semibold mb-2">Detalhes da operação</h3>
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
              <div className="pt-2 border-t border-border mt-2 text-xs">
                Você está trocando {amount} {selectedCrypto} por aproximadamente {swapDetails.netAmount.toFixed(6)} {targetCrypto}
              </div>
            </div>
          </Card>
        )}
        
        {/* Error message */}
        {!hasSufficientBalance && amount && selectedCrypto && (
          <div className="text-destructive text-sm flex items-center gap-2 mt-2">
            <AlertCircle className="h-4 w-4" />
            <span>Saldo insuficiente de {selectedCrypto}</span>
          </div>
        )}
      </div>
      
      {/* Swap button - Positioned at a fixed distance from the form */}
      <div className="pt-4 mt-2">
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
    </div>
  );
}
