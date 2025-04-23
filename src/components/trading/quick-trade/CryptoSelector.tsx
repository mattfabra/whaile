
import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChevronDown } from "lucide-react";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useWallet } from "@/contexts/WalletContext";
import { formatCurrency } from "../utils/formatters";

interface CryptoSelectorProps {
  selectedCrypto: string;
  onSelectCrypto: (symbol: string) => void;
  excludeSymbols?: string[];
}

export const CryptoSelector: React.FC<CryptoSelectorProps> = ({
  selectedCrypto,
  onSelectCrypto,
  excludeSymbols = []
}) => {
  const [open, setOpen] = useState(false);
  const { prices } = useCryptoPrices();
  const { assets } = useWallet();
  
  // Filter out excluded symbols
  const filteredPrices = prices.filter(
    p => !excludeSymbols.includes(p.symbol.toUpperCase())
  );
  
  // Find the selected crypto data
  const selectedCryptoData = prices.find(
    p => p.symbol.toUpperCase() === selectedCrypto.toUpperCase()
  );
  
  // Get user's balance for each crypto
  const getCryptoBalance = (symbol: string) => {
    const asset = assets.find(a => a.symbol.toUpperCase() === symbol.toUpperCase());
    return asset?.amount || 0;
  };
  
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
        >
          <div className="flex items-center">
            {selectedCryptoData?.image && (
              <img 
                src={selectedCryptoData.image} 
                alt={selectedCrypto} 
                className="w-5 h-5 mr-2 rounded-full"
              />
            )}
            <span>{selectedCrypto}</span>
          </div>
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <Command>
          <CommandInput placeholder="Buscar criptomoeda..." />
          <CommandEmpty>Nenhuma criptomoeda encontrada.</CommandEmpty>
          <CommandGroup className="max-h-64 overflow-auto">
            {filteredPrices.map((crypto) => (
              <CommandItem
                key={crypto.symbol}
                onSelect={() => {
                  onSelectCrypto(crypto.symbol);
                  setOpen(false);
                }}
                className="flex items-center justify-between"
              >
                <div className="flex items-center">
                  {crypto.image && (
                    <img 
                      src={crypto.image} 
                      alt={crypto.symbol} 
                      className="w-5 h-5 mr-2 rounded-full"
                    />
                  )}
                  <div>
                    <div>{crypto.symbol}</div>
                    <div className="text-xs text-muted-foreground">{crypto.name}</div>
                  </div>
                </div>
                <div className="text-xs text-right">
                  <div>${formatCurrency(crypto.price || 0, 2)}</div>
                  <div className="text-muted-foreground">
                    {formatCurrency(getCryptoBalance(crypto.symbol), 6)}
                  </div>
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
