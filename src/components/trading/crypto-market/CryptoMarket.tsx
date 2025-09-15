import React, { useState, useMemo, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp } from "lucide-react";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { CryptoLogo } from "@/components/common/CryptoLogo";
import { useNavigate } from "react-router-dom";
import { formatDecimal } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CryptoSearchBar } from "./CryptoSearchBar";
import { CryptoDetailsModal } from "./CryptoDetailsModal";
import type { CryptoPrice } from "@/services/crypto/types";

export const CryptoMarket = () => {
  const { prices, isLoading, error } = useCryptoPrices();
  const navigate = useNavigate();
  const [selectedCrypto, setSelectedCrypto] = useState<CryptoPrice | null>(null);

  if (isLoading) {
    return (
      <Card className="p-4">
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Skeleton className="w-8 h-8 rounded-full" />
                  <div className="space-y-1">
                    <Skeleton className="w-16 h-4" />
                    <Skeleton className="w-12 h-3" />
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <Skeleton className="w-16 h-4" />
                  <Skeleton className="w-12 h-3" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="p-4">
        <div className="text-center py-8">
          <p className="text-muted-foreground text-sm">
            Erro ao carregar dados do mercado
          </p>
        </div>
      </Card>
    );
  }

  // Filter and sort trending cryptocurrencies - memoized for stability
  const trendingCryptos = useMemo(() => {
    if (!prices || prices.length === 0) return [];
    
    return prices
      .filter(crypto => crypto.change24h > 0)
      .sort((a, b) => b.change24h - a.change24h)
      .slice(0, 5);
  }, [prices]);

  const handleBuyClick = useCallback((symbol: string) => {
    navigate(`/buy/${symbol.toLowerCase()}?from=cryptomarket`);
  }, [navigate]);

  const handleSearchSelect = useCallback((crypto: CryptoPrice) => {
    setSelectedCrypto(crypto);
  }, []);

  const handleCryptoClick = useCallback((crypto: CryptoPrice) => {
    setSelectedCrypto(crypto);
  }, []);

  return (
    <>
      <Card className="p-4">
        <div className="space-y-4">
          {/* Search Bar */}
          <CryptoSearchBar
            prices={prices}
            onSelect={handleSearchSelect}
            placeholder="Pesquise a criptomoeda que deseja operar..."
          />

          {/* Trending Section */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="h-4 w-4 text-success" />
              <span className="text-sm font-medium text-muted-foreground">
                Criptomoedas em Alta
              </span>
            </div>
            
            {trendingCryptos.length === 0 ? (
              <div className="text-center py-8">
                <TrendingUp className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground text-sm">
                  Nenhuma moeda em alta no momento
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {trendingCryptos.map((crypto) => (
                  <div 
                    key={crypto.symbol} 
                    className="flex items-center justify-between p-2 hover:bg-muted/50 rounded-lg transition-colors cursor-pointer"
                    onClick={() => handleCryptoClick(crypto)}
                  >
                    <div className="flex items-center space-x-3">
                      <CryptoLogo 
                        symbol={crypto.symbol} 
                        image={crypto.image} 
                        size="sm" 
                      />
                      <div>
                        <div className="font-medium text-sm">
                          {crypto.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {crypto.symbol}
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-sm font-medium">
                        ${formatDecimal(crypto.price, 2)}
                      </div>
                      <div className="flex items-center justify-end space-x-1">
                        <TrendingUp className="h-3 w-3 text-success" />
                        <span className="text-xs text-success font-medium">
                          +{formatDecimal(crypto.change24h, 2)}%
                        </span>
                      </div>
                    </div>
                    
                    <Button 
                      size="sm"
                      variant="outline"
                      className="ml-2 h-7 px-2 text-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleBuyClick(crypto.symbol);
                      }}
                    >
                      Buy
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="mt-3 p-2 bg-success/10 rounded-md">
            <p className="text-xs text-success">
              📈 Top 5 criptomoedas com maior crescimento nas últimas 24h
            </p>
          </div>
        </div>
      </Card>

      <CryptoDetailsModal
        crypto={selectedCrypto}
        open={!!selectedCrypto}
        onOpenChange={(open) => !open && setSelectedCrypto(null)}
      />
    </>
  );
};