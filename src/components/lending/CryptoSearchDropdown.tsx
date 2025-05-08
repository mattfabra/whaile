
import { useState, useRef, useEffect } from "react";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { getEstimatedApy, getEstimatedApr } from "@/services/crypto/lendingService";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";

interface CryptoOption {
  symbol: string;
  name: string;
  image?: string;
  apy: number;
  apr: number;
}

interface CryptoSearchDropdownProps {
  onSelectCrypto: (symbol: string, type: "lend" | "borrow") => void;
  placeholder?: string;
}

export function CryptoSearchDropdown({ onSelectCrypto, placeholder = "Buscar por criptomoeda..." }: CryptoSearchDropdownProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const { prices, isLoading } = useCryptoPrices();
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // List of supported cryptos
  const supportedCryptos: CryptoOption[] = [
    { symbol: "BTC", name: "Bitcoin", apy: getEstimatedApy("BTC"), apr: getEstimatedApr("BTC") },
    { symbol: "ETH", name: "Ethereum", apy: getEstimatedApy("ETH"), apr: getEstimatedApr("ETH") },
    { symbol: "SOL", name: "Solana", apy: getEstimatedApy("SOL"), apr: getEstimatedApr("SOL") },
    { symbol: "USDT", name: "Tether", apy: getEstimatedApy("USDT"), apr: getEstimatedApr("USDT") },
    { symbol: "USDC", name: "USD Coin", apy: getEstimatedApy("USDC"), apr: getEstimatedApr("USDC") },
    { symbol: "BNB", name: "Binance Coin", apy: getEstimatedApy("BNB"), apr: getEstimatedApr("BNB") },
    { symbol: "XRP", name: "XRP", apy: getEstimatedApy("XRP"), apr: getEstimatedApr("XRP") },
    { symbol: "ADA", name: "Cardano", apy: getEstimatedApy("ADA"), apr: getEstimatedApr("ADA") },
    { symbol: "DOGE", name: "Dogecoin", apy: getEstimatedApy("DOGE"), apr: getEstimatedApr("DOGE") },
  ];
  
  // Filter cryptos based on search query
  const filteredCryptos = supportedCryptos.filter(crypto =>
    crypto.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
    crypto.name.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  // Add image URLs from price data
  const cryptosWithImages = filteredCryptos.map(crypto => {
    const priceInfo = prices.find(p => p.symbol === crypto.symbol);
    return {
      ...crypto,
      image: priceInfo?.image
    };
  });
  
  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  
  return (
    <div ref={dropdownRef} className="relative">
      <div className="relative">
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={placeholder}
          className="pl-9"
          onFocus={() => setShowDropdown(true)}
        />
        <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
      </div>
      
      {showDropdown && (
        <div className="absolute z-10 mt-1 w-full bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
          {isLoading ? (
            <div className="p-3 text-center text-muted-foreground text-sm">Carregando...</div>
          ) : cryptosWithImages.length === 0 ? (
            <div className="p-3 text-center text-muted-foreground text-sm">Nenhum resultado encontrado</div>
          ) : (
            cryptosWithImages.map((crypto) => (
              <div
                key={crypto.symbol}
                className="flex items-center justify-between p-2 hover:bg-muted/50 cursor-pointer"
              >
                <div className="flex items-center gap-2" onClick={() => {
                  onSelectCrypto(crypto.symbol, "lend");
                  setShowDropdown(false);
                  setSearchQuery("");
                }}>
                  {crypto.image && (
                    <img
                      src={crypto.image}
                      alt={crypto.symbol}
                      className="w-6 h-6 rounded-full"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/placeholder.svg";
                      }}
                    />
                  )}
                  <div className="flex flex-col">
                    <span className="font-medium">{crypto.symbol}</span>
                    <span className="text-xs text-muted-foreground">{crypto.name}</span>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <div 
                    className="text-sm px-2 py-0.5 bg-green-500/10 text-green-500 rounded hover:bg-green-500/20"
                    onClick={() => {
                      onSelectCrypto(crypto.symbol, "lend");
                      setShowDropdown(false);
                      setSearchQuery("");
                    }}
                  >
                    <span className="whitespace-nowrap">{formatStakingNumber(crypto.apy)}% APY</span>
                  </div>
                  <div 
                    className="text-sm px-2 py-0.5 bg-amber-500/10 text-amber-500 rounded hover:bg-amber-500/20"
                    onClick={() => {
                      onSelectCrypto(crypto.symbol, "borrow");
                      setShowDropdown(false);
                      setSearchQuery("");
                    }}
                  >
                    <span className="whitespace-nowrap">{formatStakingNumber(crypto.apr)}% APR</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
