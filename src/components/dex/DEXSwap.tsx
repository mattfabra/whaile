import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ArrowUpDown, Settings, Info, ChevronDown } from "lucide-react";
import { dexService } from "@/services/contracts/dexService";
import { SwapQuote, TokenInfo } from "@/types/contracts";
import { toast } from "sonner";
import { formatCurrency } from "@/utils/cryptoFormatters";
import { useWallet } from "@/contexts/WalletContext";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { useRealDex } from "@/hooks/useRealDex";
import { securityService } from "@/services/dex/securityService";
import { priceService } from "@/services/dex/priceService";
import { RouteVisualization } from "./RouteVisualization";

export const DEXSwap: React.FC = () => {
  const { user } = useAuth();
  const { assets, buyAsset, sellAsset } = useWallet();
  const { address, isConnected, signer } = useUnifiedWallet();
  const { currentNetwork } = useNetwork();
  const { isInitialized: isDexInitialized, error: dexError } = useRealDex();
  const [tokens] = useState<TokenInfo[]>(dexService.getSupportedTokens());
  const [fromToken, setFromToken] = useState<string>(tokens[0]?.symbol || "");
  const [toToken, setToToken] = useState<string>(tokens[1]?.symbol || "");
  const [fromAmount, setFromAmount] = useState<string>("");
  const [quote, setQuote] = useState<SwapQuote | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [slippage, setSlippage] = useState<number>(0.5);
  const [showRouteDetails, setShowRouteDetails] = useState(false);

  // Enable real DEX when wallet is connected
  useEffect(() => {
    if (isConnected && signer) {
      dexService.enableRealDex(signer);
    } else {
      dexService.disableRealDex();
    }
  }, [isConnected, signer]);

  // Reset quote when network changes
  useEffect(() => {
    setQuote(null);
    setFromAmount("");
    console.log('Network changed, DEX will reinitialize via useRealDex');
  }, [currentNetwork.chainId]);

  // Get real balances from wallet
  const getTokenBalance = (symbol: string): number => {
    const asset = assets.find(a => a.symbol.toUpperCase() === symbol.toUpperCase());
    return asset?.amount || 0;
  };

  const fromTokenBalance = getTokenBalance(fromToken);
  const toTokenBalance = getTokenBalance(toToken);

  const getTokenBySymbol = (symbol: string) => tokens.find(t => t.symbol === symbol);

  useEffect(() => {
    if (fromToken && toToken && fromAmount && parseFloat(fromAmount) > 0) {
      fetchQuote();
    } else {
      setQuote(null);
    }
  }, [fromToken, toToken, fromAmount]);

  const fetchQuote = async () => {
    if (!fromToken || !toToken || !fromAmount) return;
    
    setIsLoading(true);
    try {
      const newQuote = await dexService.getSwapQuote(fromToken, toToken, fromAmount);
      setQuote(newQuote);
    } catch (error) {
      console.error("Failed to fetch quote:", error);
      toast.error("Failed to fetch swap quote");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwapTokens = () => {
    const temp = fromToken;
    setFromToken(toToken);
    setToToken(temp);
    setFromAmount("");
    setQuote(null);
  };

  const handleSwap = async () => {
    if (!user) {
      toast.error("Please login first");
      return;
    }

    if (!isConnected) {
      toast.error("Please connect your wallet first");
      return;
    }

    if (!quote || !fromToken || !toToken) {
      toast.error("Please get a quote first");
      return;
    }

    const amountIn = parseFloat(quote.amountIn);
    if (amountIn > fromTokenBalance) {
      toast.error(`Insufficient ${fromToken} balance`);
      return;
    }

    setIsLoading(true);
    try {
      const result = await dexService.executeSwap(
        fromToken,
        toToken,
        quote.amountIn,
        quote.minimumReceived,
        slippage
      );

      if (result.success) {
        // Update wallet balances after successful swap
        const amountOut = parseFloat(quote.amountOut);
        
        // Deduct from source asset
        sellAsset(fromToken, amountIn, 1);
        
        // Add to target asset - find existing asset or create new one
        const targetAsset = assets.find(a => a.symbol.toUpperCase() === toToken.toUpperCase());
        const tokenInfo = tokens.find(t => t.symbol === toToken);
        
        if (targetAsset) {
          // Asset exists, just add to it
          buyAsset(toToken, targetAsset.name, amountOut, 1);
        } else {
          // Create new asset with proper name
          const assetName = tokenInfo?.name || toToken;
          buyAsset(toToken, assetName, amountOut, 1);
        }

        toast.success(`Swap successful! Received ${formatCurrency(amountOut, 6)} ${toToken}`);
        setFromAmount("");
        setQuote(null);
        
        // Trigger portfolio refresh
        window.dispatchEvent(new CustomEvent('refresh-portfolio'));
      } else {
        toast.error(result.error || "Swap failed");
      }
    } catch (error) {
      console.error("Swap error:", error);
      toast.error("Swap failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const fromTokenInfo = getTokenBySymbol(fromToken);
  const toTokenInfo = getTokenBySymbol(toToken);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Swap Tokens</CardTitle>
          <Button variant="ghost" size="icon">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* From Token */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted-foreground">From</label>
          <div className="flex space-x-2">
            <Select value={fromToken} onValueChange={setFromToken}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {tokens
                  .filter(token => token.symbol !== toToken)
                  .map(token => (
                    <SelectItem key={token.symbol} value={token.symbol}>
                      <div className="flex items-center space-x-2">
                        <span>{token.symbol}</span>
                      </div>
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <div className="flex-1 relative">
              <Input
                type="number"
                placeholder="0.0"
                value={fromAmount}
                onChange={(e) => setFromAmount(e.target.value)}
                className="pr-12"
              />
              {fromTokenBalance > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-7 px-2 text-xs"
                  onClick={() => setFromAmount(fromTokenBalance.toString())}
                >
                  MAX
                </Button>
              )}
            </div>
          </div>
          {fromTokenInfo && (
            <p className="text-xs text-muted-foreground">
              Balance: {formatCurrency(fromTokenBalance, 6)} {fromTokenInfo.symbol}
            </p>
          )}
        </div>

        {/* Swap Button */}
        <div className="flex justify-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleSwapTokens}
            className="rounded-full bg-accent hover:bg-accent/80"
          >
            <ArrowUpDown className="h-4 w-4" />
          </Button>
        </div>

        {/* To Token */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-muted-foreground">To</label>
          <div className="flex space-x-2">
            <Select value={toToken} onValueChange={setToToken}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {tokens
                  .filter(token => token.symbol !== fromToken)
                  .map(token => (
                    <SelectItem key={token.symbol} value={token.symbol}>
                      <div className="flex items-center space-x-2">
                        <span>{token.symbol}</span>
                      </div>
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <Input
              type="text"
              placeholder="0.0"
              value={quote?.amountOut || ""}
              readOnly
              className="flex-1 bg-muted"
            />
          </div>
          {toTokenInfo && (
            <p className="text-xs text-muted-foreground">
              Balance: {formatCurrency(toTokenBalance, 6)} {toTokenInfo.symbol}
            </p>
          )}
        </div>

        {/* Quote Details */}
        {quote && (
          <div className="bg-accent/30 p-4 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Price Impact</span>
              <span className={quote.priceImpact > 3 ? "text-destructive" : "text-foreground"}>
                {quote.priceImpact.toFixed(2)}%
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Trading Fee</span>
              <span>{formatCurrency(parseFloat(quote.fee), 6)} {fromToken}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Minimum Received</span>
              <span>{formatCurrency(parseFloat(quote.minimumReceived), 6)} {toToken}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Slippage Tolerance</span>
              <span>{slippage}%</span>
            </div>
            {quote.priceSource && (
              <div className="flex justify-between items-center text-xs pt-2 border-t border-border/50">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Info className="h-3 w-3" />
                  Price from
                </span>
                <span className="flex items-center gap-1">
                  {quote.priceSource === 'chainlink' ? '🔗 Chainlink' : 
                   quote.priceSource === 'pool' ? '💧 Pool Reserves' :
                   quote.priceSource === 'coingecko' ? '🦎 CoinGecko' : 
                   quote.priceSource === 'database' ? '💾 Database' : '⚠️ Fallback'}
                  {quote.priceConfidence && (
                    <span className="text-muted-foreground ml-1">
                      ({(quote.priceConfidence * 100).toFixed(0)}%)
                    </span>
                  )}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Route Visualization (for multi-hop) */}
        {quote && quote.routeSteps && quote.routeSteps.length > 0 && (
          <Collapsible open={showRouteDetails} onOpenChange={setShowRouteDetails}>
            <CollapsibleTrigger asChild>
              <Button 
                variant="ghost" 
                className="w-full flex items-center justify-between text-sm"
              >
                <span>
                  {quote.routeSteps.length > 1 ? 'Multi-Hop Route' : 'Swap Route'} ({quote.route.length} tokens)
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform ${showRouteDetails ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <RouteVisualization 
                steps={quote.routeSteps} 
                confidence={quote.routeConfidence}
              />
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* DEX Status */}
        {isConnected && dexError && (
          <div className="text-xs text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20 p-2 rounded">
            ⚠️ Real DEX unavailable: {dexError}. Using simulated swaps.
          </div>
        )}
        
        {isConnected && isDexInitialized && (
          <div className="text-xs text-green-600 bg-green-50 dark:bg-green-900/20 p-2 rounded">
            ✅ Real DEX enabled - Swaps will execute on-chain
          </div>
        )}

        {/* Swap Button */}
        <Button
          onClick={handleSwap}
          disabled={
            !user || 
            !isConnected ||
            !quote || 
            isLoading || 
            !fromAmount || 
            parseFloat(fromAmount) <= 0 ||
            parseFloat(quote?.amountIn || "0") > fromTokenBalance
          }
          className="w-full"
          size="lg"
        >
          {!user ? "Login Required" :
           !isConnected ? "Connect Wallet" :
           isLoading ? "Processing..." : 
           parseFloat(quote?.amountIn || "0") > fromTokenBalance ? "Insufficient Balance" :
           isDexInitialized ? "Swap (Real DEX)" : "Swap (Simulated)"}
        </Button>

        {/* Warning for high price impact */}
        {quote && quote.priceImpact > 3 && (
          <div className="flex items-center space-x-2 text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
            <Info className="h-4 w-4 flex-shrink-0" />
            <span>High price impact! Consider smaller trade size.</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};