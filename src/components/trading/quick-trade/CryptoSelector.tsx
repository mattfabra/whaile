/**
 * COMPONENT: CryptoSelector
 * 
 * Seletor de criptomoedas com saldos REAIS on-chain.
 * 
 * REGRAS IMUTÁVEIS (CADEADO):
 * 1. Saldos vêm de useOnchainAssets (ETH via getBalance, ERC20 via balanceOf)
 * 2. ETH aparece como opção selecionável
 * 3. Nenhum dado mockado para saldos
 */

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChevronDown, Link2 } from "lucide-react";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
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
  
  // ═══════════════════════════════════════════════════════════════════
  // SALDOS ON-CHAIN REAIS (não mockados)
  // ═══════════════════════════════════════════════════════════════════
  const { getAssetBalance, isOnChain } = useOnchainAssets();
  
  // Filter out excluded symbols
  const filteredPrices = prices.filter(
    p => !excludeSymbols.includes(p.symbol.toUpperCase())
  );
  
  // Find the selected crypto data
  const selectedCryptoData = prices.find(
    p => p.symbol.toUpperCase() === selectedCrypto.toUpperCase()
  );
  
  // Get user's REAL on-chain balance for each crypto
  const getCryptoBalance = (symbol: string) => {
    return getAssetBalance(symbol);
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
            {isOnChain && selectedCrypto && (
              <Link2 className="ml-1.5 h-3 w-3 text-emerald-500" />
            )}
          </div>
          <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0">
        <Command>
          <CommandInput placeholder="Buscar criptomoeda..." />
          <CommandEmpty>Nenhuma criptomoeda encontrada.</CommandEmpty>
          <CommandGroup className="max-h-64 overflow-auto">
            {filteredPrices.map((crypto) => {
              const balance = getCryptoBalance(crypto.symbol);
              const hasBalance = balance > 0;
              
              return (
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
                      <div className="flex items-center gap-1">
                        {crypto.symbol}
                        {isOnChain && hasBalance && (
                          <Link2 className="h-3 w-3 text-emerald-500" />
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">{crypto.name}</div>
                    </div>
                  </div>
                  <div className="text-xs text-right">
                    <div>${formatCurrency(crypto.price || 0, 2)}</div>
                    <div className={hasBalance ? "text-foreground font-medium" : "text-muted-foreground"}>
                      {formatCurrency(balance, 6)}
                    </div>
                  </div>
                </CommandItem>
              );
            })}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
