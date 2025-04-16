
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CryptoDropdown } from "../CryptoDropdown";
import { CryptoDisplay } from "../CryptoDisplay";
import { CryptoPrice } from "@/services/crypto/types";
import { RefObject } from "react";

interface SwapInputProps {
  label: string;
  showDropdown: boolean;
  setShowDropdown: (show: boolean) => void;
  dropdownRef: RefObject<HTMLDivElement>;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isLoading: boolean;
  filteredCryptos: CryptoPrice[];
  selectedCrypto: string;
  getCryptoName: (symbol: string) => string;
  prices: CryptoPrice[];
  onSelectCrypto: (symbol: string) => void;
  onChangeClick: () => void;
  amount: string;
  onAmountChange: (value: string) => void;
  calculatedValue?: string | null;
  showMaxButton?: boolean;
  onMaxClick?: () => void;
  lastUpdate?: Date;
  readOnly?: boolean;
}

export const SwapInput = ({
  label,
  showDropdown,
  setShowDropdown,
  dropdownRef,
  searchQuery,
  setSearchQuery,
  isLoading,
  filteredCryptos,
  selectedCrypto,
  getCryptoName,
  prices,
  onSelectCrypto,
  onChangeClick,
  amount,
  onAmountChange,
  calculatedValue,
  showMaxButton,
  onMaxClick,
  lastUpdate,
  readOnly
}: SwapInputProps) => {
  return (
    <div className="p-4 border border-border rounded-lg bg-card shadow-sm relative">
      <div className="mb-2 text-sm font-medium text-muted-foreground">{label}</div>
      
      <div className="flex items-center justify-between mb-2">
        <div className="w-3/4">
          {showDropdown ? (
            <div className="relative z-50">
              <CryptoDropdown
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                showDropdown={showDropdown}
                setShowDropdown={setShowDropdown}
                dropdownRef={dropdownRef}
                isLoading={isLoading}
                filteredCryptos={filteredCryptos}
                onSelectCrypto={onSelectCrypto}
                placeholder="Select currency"
                lastUpdate={lastUpdate}
              />
            </div>
          ) : (
            <CryptoDisplay 
              selectedCrypto={selectedCrypto}
              getCryptoName={getCryptoName}
              prices={prices}
              placeholderText="Select currency"
              onChangeClick={onChangeClick}
              lastUpdate={lastUpdate}
            />
          )}
        </div>
        
        {showMaxButton && onMaxClick && (
          <Button 
            onClick={onMaxClick}
            variant="outline" 
            size="sm"
            className="h-8 px-2 ml-2 text-xs"
          >
            MAX
          </Button>
        )}
      </div>
      
      <div className="relative mt-2">
        <Input
          type="number"
          value={amount}
          onChange={(e) => onAmountChange(e.target.value)}
          className="w-full p-2 text-xl font-medium bg-background border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
          placeholder="0.00"
          min="0"
          step="any"
          readOnly={readOnly}
        />
        {calculatedValue && (
          <div className="text-xs text-muted-foreground mt-1 text-right">
            ≈ {calculatedValue}
          </div>
        )}
      </div>
    </div>
  );
};
