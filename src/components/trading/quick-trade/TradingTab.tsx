import { useState, useRef, useMemo, useEffect } from "react";
import { CryptoDropdown } from "./CryptoDropdown";
import { CryptoDisplay } from "./CryptoDisplay";
import { AmountInput } from "./AmountInput";
import { TradingActions } from "./TradingActions";
import { CryptoPrice } from "@/services/crypto/types";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/contexts/WalletContext";

interface TradingTabProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  showDropdown: boolean;
  setShowDropdown: (show: boolean) => void;
  filteredCryptos: CryptoPrice[];
  isLoading: boolean;
  selectedCrypto: string;
  setSelectedCrypto: (symbol: string) => void;
  amount: string;
  setAmount: (amount: string) => void;
  setTradeType: (type: "buy" | "sell" | "swap") => void;
  setShowConfirm: (show: boolean) => void;
  prices: CryptoPrice[];
  getCryptoName: (symbol: string) => string;
  lastUpdate?: Date;
  onRefresh?: () => void;
}

export const TradingTab: React.FC<TradingTabProps> = ({
  searchQuery,
  setSearchQuery,
  showDropdown,
  setShowDropdown,
  filteredCryptos,
  isLoading,
  selectedCrypto,
  setSelectedCrypto,
  amount,
  setAmount,
  setTradeType,
  setShowConfirm,
  prices,
  getCryptoName,
  lastUpdate,
  onRefresh
}) => {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { assets } = useWallet();

  // Obter preço atual da cripto selecionada
  const selectedCryptoPrice = useMemo(() => {
    if (!selectedCrypto) return 0;
    return prices.find(c => c.symbol === selectedCrypto)?.price || 0;
  }, [selectedCrypto, prices]);

  // Obter saldo da cripto selecionada
  const userAsset = useMemo(() => {
    if (!selectedCrypto) return null;
    return assets.find(asset => asset.symbol.toUpperCase() === selectedCrypto.toUpperCase());
  }, [selectedCrypto, assets]);

  // Atualiza search query ao trocar crypto selecionada
  useEffect(() => {
    if (selectedCrypto) {
      setSearchQuery(selectedCrypto);
    }
  }, [selectedCrypto, setSearchQuery]);

  const handleSelectCrypto = (symbol: string) => {
    setSelectedCrypto(symbol);
    setShowDropdown(false);
  };

  // Novo handler para botão MAX
  const handleMaxClick = () => {
    if (userAsset && userAsset.amount > 0) {
      // Aplique margem para segurança mínima (evita problemas de precisão)
      const safetyMargin = 0.000001;
      const safeAmount = Math.max(0, userAsset.amount - safetyMargin);
      const formattedAmount = parseFloat(safeAmount.toFixed(8));
      setAmount(formattedAmount.toString());
    }
  };

  // Calcula o valor estimado em USDT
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

  const handleChangeCrypto = () => {
    setSearchQuery("");
    setShowDropdown(true);
  };

  return (
    <div className="space-y-6 relative">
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

      <div className="relative z-[100]">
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
            placeholder="Search for any cryptocurrency..."
            lastUpdate={lastUpdate}
          />
        ) : (
          <CryptoDisplay
            selectedCrypto={selectedCrypto}
            getCryptoName={getCryptoName}
            prices={prices}
            placeholderText="Select a cryptocurrency"
            onChangeClick={handleChangeCrypto}
            lastUpdate={lastUpdate}
          />
        )}
      </div>

      <div className="mt-6 relative z-[1]">
        <AmountInput
          amount={amount}
          setAmount={setAmount}
          calculatedValue={calculatedValue}
          maxAmount={userAsset?.amount || 0}
          onMaxClick={handleMaxClick}
          selectedCrypto={selectedCrypto}
          tradeType="buy" // ou "sell" - para QuickTrade, tradeType é manipulada no context/ações
          usdtBalance={0} // NÃO usado mais
          usdtSpendAmount={""} // NÃO usado mais
          setUsdtSpendAmount={() => {}} // NÃO usado mais
          cryptoPrice={selectedCryptoPrice}
          userBalance={userAsset?.amount || 0}
        />
      </div>

      <div className="mt-6">
        <TradingActions
          selectedCrypto={selectedCrypto}
          amount={amount}
          onBuy={() => {
            setTradeType("buy");
            setShowConfirm(true);
          }}
          onSell={() => {
            setTradeType("sell");
            setShowConfirm(true);
          }}
        />
      </div>
    </div>
  );
};
