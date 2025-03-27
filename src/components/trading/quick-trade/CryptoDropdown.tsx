
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CryptoPrice } from "@/services/crypto/types";
import { useEffect } from "react";

interface CryptoDropdownProps {
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  showDropdown: boolean;
  setShowDropdown: (show: boolean) => void;
  dropdownRef: React.RefObject<HTMLDivElement>;
  isLoading: boolean;
  filteredCryptos: CryptoPrice[];
  onSelectCrypto: (symbol: string) => void;
  placeholder: string;
  lastUpdate?: Date;
}

export const CryptoDropdown: React.FC<CryptoDropdownProps> = ({
  searchQuery,
  setSearchQuery,
  showDropdown,
  setShowDropdown,
  dropdownRef,
  isLoading,
  filteredCryptos,
  onSelectCrypto,
  placeholder,
  lastUpdate
}) => {
  // Add data-dropdown-ref attribute to help with click outside detection
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      if (!(e.target instanceof Node)) return;
      
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };

    if (showDropdown) {
      document.addEventListener('mousedown', handleGlobalClick);
    }
    
    return () => {
      document.removeEventListener('mousedown', handleGlobalClick);
    };
  }, [showDropdown, setShowDropdown, dropdownRef]);
  
  return (
    <div className="relative" ref={dropdownRef} data-dropdown-ref="true">
      <div 
        className="flex items-center relative cursor-pointer"
        onClick={() => setShowDropdown(true)}
      >
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder={placeholder}
          className="pl-9 cursor-pointer"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          onClick={(e) => {
            e.stopPropagation();
            setShowDropdown(true);
          }}
        />
      </div>
      {showDropdown && (
        <div className="absolute z-50 w-full mt-1 bg-background border rounded-md shadow-lg">
          {lastUpdate && (
            <div className="px-2 py-1 text-xs text-muted-foreground text-right border-b">
              Last updated: {lastUpdate.toLocaleTimeString()}
            </div>
          )}
          <div className="max-h-60 overflow-auto p-1">
            {isLoading && (
              <div className="p-2 text-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
              </div>
            )}
            
            {!isLoading && filteredCryptos.length > 0 ? (
              filteredCryptos.map((crypto) => (
                <div
                  key={crypto.symbol}
                  className={`p-2 hover:bg-muted rounded cursor-pointer flex justify-between items-center ${searchQuery === crypto.symbol ? 'bg-muted' : ''}`}
                  onClick={() => {
                    onSelectCrypto(crypto.symbol);
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{crypto.symbol}</span>
                    <span className="text-muted-foreground text-sm">{crypto.name || crypto.symbol}</span>
                  </div>
                  <div>
                    <span className="text-sm">${crypto.price.toLocaleString()}</span>
                    <span className={`text-xs ml-2 ${crypto.change24h >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {crypto.change24h >= 0 ? '+' : ''}{crypto.change24h.toFixed(2)}%
                    </span>
                  </div>
                </div>
              ))
            ) : !isLoading ? (
              <div className="p-2 text-muted-foreground text-center">No cryptocurrencies found</div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
