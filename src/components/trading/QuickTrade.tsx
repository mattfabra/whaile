
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { useState, useEffect, useRef, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { Search, ArrowDownUp } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useWallet } from "@/contexts/WalletContext";

export const QuickTrade = () => {
  const [amount, setAmount] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [tradeType, setTradeType] = useState<"buy" | "sell" | "swap">("buy");
  const [selectedCrypto, setSelectedCrypto] = useState("");
  const [targetCrypto, setTargetCrypto] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [targetSearchQuery, setTargetSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [showTargetDropdown, setShowTargetDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const targetDropdownRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { prices, isLoading } = useCryptoPrices();
  const { buyAsset, sellAsset, assets, balance } = useWallet();

  // Calcula o valor em dinheiro da quantidade de criptomoeda selecionada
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

  // Calcula o valor estimado em tokens de destino para swap
  const estimatedTargetAmount = useMemo(() => {
    if (!selectedCrypto || !targetCrypto || !amount || isNaN(parseFloat(amount))) return null;
    
    const sourcePrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    const targetPrice = prices.find(c => c.symbol === targetCrypto)?.price || 0;
    
    if (targetPrice === 0) return null;
    
    const numAmount = parseFloat(amount);
    const value = numAmount * sourcePrice / targetPrice;
    
    return value > 0 ? value.toFixed(6) : null;
  }, [selectedCrypto, targetCrypto, amount, prices]);

  // Safer filtering with null checks and useMemo for performance
  const filteredCryptos = useMemo(() => 
    prices.filter(
      (crypto) => 
        searchQuery === "" || 
        (crypto.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
        crypto.symbol.toLowerCase().includes(searchQuery.toLowerCase()))
    ),
    [prices, searchQuery]
  );

  const filteredTargetCryptos = useMemo(() => 
    prices.filter(
      (crypto) => 
        targetSearchQuery === "" || 
        (crypto.name?.toLowerCase().includes(targetSearchQuery.toLowerCase()) || 
        crypto.symbol.toLowerCase().includes(targetSearchQuery.toLowerCase()))
    ),
    [prices, targetSearchQuery]
  );

  // Handle clicks outside dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
      if (targetDropdownRef.current && !targetDropdownRef.current.contains(event.target as Node)) {
        setShowTargetDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Clean, memoized trade handler to prevent unnecessary re-calculations
  const handleTrade = () => {
    if (!selectedCrypto || !amount) return;
    
    const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    const numAmount = parseFloat(amount);
    
    if (tradeType === "swap" && targetCrypto) {
      // Handle swap
      const targetPrice = prices.find(c => c.symbol === targetCrypto)?.price || 0;
      
      // First sell the selected crypto
      sellAsset(selectedCrypto, numAmount, selectedPrice);
      
      // Then buy the target crypto with equivalent value
      const valueToSwap = numAmount * selectedPrice;
      const amountToBuy = valueToSwap / targetPrice;
      
      const targetCryptoName = getCryptoName(targetCrypto);
      
      buyAsset(targetCrypto, targetCryptoName, amountToBuy, targetPrice);
      
      toast({
        title: "Swap Successful",
        description: `Successfully swapped ${numAmount} ${selectedCrypto} to ${amountToBuy.toFixed(6)} ${targetCrypto}`,
      });
    } else if (tradeType === "buy") {
      // Handle buy
      const cryptoName = getCryptoName(selectedCrypto);
      
      buyAsset(
        selectedCrypto, 
        cryptoName, 
        numAmount, 
        selectedPrice
      );
      
      toast({
        title: "Purchase Successful",
        description: `Successfully bought ${numAmount} ${selectedCrypto}`,
      });
    } else if (tradeType === "sell") {
      // Handle sell
      sellAsset(selectedCrypto, numAmount, selectedPrice);
      
      toast({
        title: "Sale Successful",
        description: `Successfully sold ${numAmount} ${selectedCrypto}`,
      });
    }
    
    setShowConfirm(false);
    setAmount("");
  };

  const formatDate = (date: Date) => {
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    });
  };

  const handleSwapDirection = () => {
    // Swap the selected tokens
    const tempCrypto = selectedCrypto;
    setSelectedCrypto(targetCrypto);
    setTargetCrypto(tempCrypto);
    
    // Also swap the search queries
    const tempQuery = searchQuery;
    setSearchQuery(targetSearchQuery);
    setTargetSearchQuery(tempQuery);
  };

  // Check if user has enough balance for buy or enough crypto for sell
  const validateTransaction = () => {
    if (!selectedCrypto || !amount) return false;
    
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return false;
    
    const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    
    if (tradeType === "buy") {
      // Check if user has enough balance
      return balance >= numAmount * selectedPrice;
    } 
    else if (tradeType === "sell") {
      // Check if user has enough of the crypto
      const userAsset = assets.find(a => a.symbol === selectedCrypto);
      return userAsset ? userAsset.amount >= numAmount : false;
    }
    else if (tradeType === "swap" && targetCrypto) {
      // Check if user has enough of the source crypto
      const userAsset = assets.find(a => a.symbol === selectedCrypto);
      return userAsset ? userAsset.amount >= numAmount : false;
    }
    
    return false;
  };

  const getErrorMessage = () => {
    if (!selectedCrypto || !amount) return "Please select a cryptocurrency and enter an amount";
    
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) return "Please enter a valid amount";
    
    const selectedPrice = prices.find(c => c.symbol === selectedCrypto)?.price || 0;
    
    if (tradeType === "buy" && balance < numAmount * selectedPrice) {
      return `Insufficient balance. You need $${(numAmount * selectedPrice).toLocaleString()} but have $${balance.toLocaleString()}`;
    } 
    else if (tradeType === "sell") {
      const userAsset = assets.find(a => a.symbol === selectedCrypto);
      if (!userAsset || userAsset.amount < numAmount) {
        const available = userAsset ? userAsset.amount : 0;
        return `Insufficient ${selectedCrypto}. You have ${available} but want to sell ${numAmount}`;
      }
    }
    else if (tradeType === "swap") {
      const userAsset = assets.find(a => a.symbol === selectedCrypto);
      if (!userAsset || userAsset.amount < numAmount) {
        const available = userAsset ? userAsset.amount : 0;
        return `Insufficient ${selectedCrypto}. You have ${available} but want to swap ${numAmount}`;
      }
      if (!targetCrypto) {
        return "Please select a target cryptocurrency";
      }
    }
    
    return "";
  };

  // Safe helper function to get crypto name
  const getCryptoName = (symbol: string) => {
    return prices.find(c => c.symbol === symbol)?.name || symbol;
  };

  const isValid = validateTransaction();
  const errorMessage = getErrorMessage();

  // Use memoized crypto selections to prevent re-renders
  const selectedCryptoDisplay = useMemo(() => {
    if (!selectedCrypto) return null;
    
    return (
      <div className="flex justify-between items-center">
        <div>
          <span className="font-medium">{selectedCrypto}</span>
          <span className="text-muted-foreground text-sm ml-2">
            {getCryptoName(selectedCrypto)}
          </span>
        </div>
        <span>${prices.find(c => c.symbol === selectedCrypto)?.price.toLocaleString()}</span>
      </div>
    );
  }, [selectedCrypto, prices]);

  const targetCryptoDisplay = useMemo(() => {
    if (!targetCrypto) return null;
    
    return (
      <div className="flex justify-between items-center">
        <div>
          <span className="font-medium">{targetCrypto}</span>
          <span className="text-muted-foreground text-sm ml-2">
            {getCryptoName(targetCrypto)}
          </span>
        </div>
        <span>${prices.find(c => c.symbol === targetCrypto)?.price.toLocaleString()}</span>
      </div>
    );
  }, [targetCrypto, prices]);

  return (
    <Card className="p-4">
      <Tabs defaultValue="trade" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-4">
          <TabsTrigger value="trade">Quick Trade</TabsTrigger>
          <TabsTrigger value="swap">Swap</TabsTrigger>
        </TabsList>

        <TabsContent value="trade">
          <div className="space-y-4">
            <div className="relative" ref={dropdownRef}>
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search for any cryptocurrency..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
              />
              {showDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-background border rounded-md shadow-lg">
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
                          className="p-2 hover:bg-muted rounded cursor-pointer flex justify-between items-center"
                          onClick={() => {
                            setSelectedCrypto(crypto.symbol);
                            setSearchQuery("");
                            setShowDropdown(false);
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{crypto.symbol}</span>
                            <span className="text-muted-foreground text-sm">{crypto.name || crypto.symbol}</span>
                          </div>
                          <span className="text-sm">${crypto.price.toLocaleString()}</span>
                        </div>
                      ))
                    ) : !isLoading ? (
                      <div className="p-2 text-muted-foreground text-center">No cryptocurrencies found</div>
                    ) : null}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-muted/30 p-2 rounded-md">
              {selectedCryptoDisplay || (
                <p className="text-sm text-muted-foreground text-center">Select a cryptocurrency</p>
              )}
            </div>

            <div className="space-y-2">
              <Input 
                type="number" 
                placeholder="Amount" 
                className="flex-1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              
              {calculatedValue && (
                <div className="text-sm text-muted-foreground bg-muted/30 p-2 rounded-md flex justify-between">
                  <span>Valor estimado:</span>
                  <span className="font-medium text-foreground">{calculatedValue}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button 
                className="bg-success hover:bg-success/90"
                onClick={() => {
                  if (!selectedCrypto || !amount) {
                    toast({
                      title: "Error",
                      description: "Please select a cryptocurrency and enter an amount",
                      variant: "destructive",
                    });
                    return;
                  }
                  setTradeType("buy");
                  setShowConfirm(true);
                }}
              >
                Buy
              </Button>
              <Button 
                className="bg-destructive hover:bg-destructive/90"
                onClick={() => {
                  if (!selectedCrypto || !amount) {
                    toast({
                      title: "Error",
                      description: "Please select a cryptocurrency and enter an amount",
                      variant: "destructive",
                    });
                    return;
                  }
                  setTradeType("sell");
                  setShowConfirm(true);
                }}
              >
                Sell
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="swap">
          <div className="space-y-4">
            <div className="relative" ref={dropdownRef}>
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="From (Token)"
                className="pl-9"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowDropdown(true);
                }}
                onFocus={() => setShowDropdown(true)}
              />
              {showDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-background border rounded-md shadow-lg">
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
                          className="p-2 hover:bg-muted rounded cursor-pointer flex justify-between items-center"
                          onClick={() => {
                            setSelectedCrypto(crypto.symbol);
                            setSearchQuery("");
                            setShowDropdown(false);
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{crypto.symbol}</span>
                            <span className="text-muted-foreground text-sm">{crypto.name || crypto.symbol}</span>
                          </div>
                          <span className="text-sm">${crypto.price.toLocaleString()}</span>
                        </div>
                      ))
                    ) : !isLoading ? (
                      <div className="p-2 text-muted-foreground text-center">No cryptocurrencies found</div>
                    ) : null}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-muted/30 p-2 rounded-md">
              {selectedCryptoDisplay || (
                <p className="text-sm text-muted-foreground text-center">Select from token</p>
              )}
            </div>

            <div className="flex justify-center">
              <Button 
                variant="outline" 
                size="icon" 
                className="rounded-full h-10 w-10 bg-blue-100 hover:bg-blue-200 border-blue-300 transition-all transform hover:scale-110"
                onClick={handleSwapDirection}
              >
                <ArrowDownUp className="h-5 w-5 text-blue-600" />
              </Button>
            </div>

            <div className="relative" ref={targetDropdownRef}>
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="To (Token)"
                className="pl-9"
                value={targetSearchQuery}
                onChange={(e) => {
                  setTargetSearchQuery(e.target.value);
                  setShowTargetDropdown(true);
                }}
                onFocus={() => setShowTargetDropdown(true)}
              />
              {showTargetDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-background border rounded-md shadow-lg">
                  <div className="max-h-60 overflow-auto p-1">
                    {isLoading && (
                      <div className="p-2 text-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
                      </div>
                    )}
                    
                    {!isLoading && filteredTargetCryptos.length > 0 ? (
                      filteredTargetCryptos.map((crypto) => (
                        <div
                          key={crypto.symbol}
                          className="p-2 hover:bg-muted rounded cursor-pointer flex justify-between items-center"
                          onClick={() => {
                            setTargetCrypto(crypto.symbol);
                            setTargetSearchQuery("");
                            setShowTargetDropdown(false);
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{crypto.symbol}</span>
                            <span className="text-muted-foreground text-sm">{crypto.name || crypto.symbol}</span>
                          </div>
                          <span className="text-sm">${crypto.price.toLocaleString()}</span>
                        </div>
                      ))
                    ) : !isLoading ? (
                      <div className="p-2 text-muted-foreground text-center">No cryptocurrencies found</div>
                    ) : null}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-muted/30 p-2 rounded-md">
              {targetCryptoDisplay || (
                <p className="text-sm text-muted-foreground text-center">Select to token</p>
              )}
            </div>

            <div className="space-y-2">
              <Input 
                type="number" 
                placeholder="Amount" 
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              
              {calculatedValue && selectedCrypto && (
                <div className="text-sm text-muted-foreground bg-muted/30 p-2 rounded-md flex justify-between">
                  <span>Valor estimado:</span>
                  <span className="font-medium text-foreground">{calculatedValue}</span>
                </div>
              )}
              
              {estimatedTargetAmount && targetCrypto && (
                <div className="text-sm text-muted-foreground bg-muted/30 p-2 rounded-md flex justify-between">
                  <span>Quantidade estimada de {targetCrypto}:</span>
                  <span className="font-medium text-foreground">{estimatedTargetAmount}</span>
                </div>
              )}
            </div>

            <Button 
              className="w-full"
              onClick={() => {
                if (!selectedCrypto || !targetCrypto || !amount) {
                  toast({
                    title: "Error",
                    description: "Please select tokens and enter an amount",
                    variant: "destructive",
                  });
                  return;
                }
                setTradeType("swap");
                setShowConfirm(true);
              }}
            >
              Swap Tokens
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {tradeType === "swap" ? "Confirm Swap" : `Confirm ${tradeType === "buy" ? "Purchase" : "Sale"}`}
            </DialogTitle>
            <DialogDescription>
              Please review the details of your transaction before confirming.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Operation:</span>
                <span className="font-medium">
                  {tradeType === "swap" ? "Token Swap" : tradeType === "buy" ? "Buy" : "Sell"}
                </span>
              </div>
              
              {tradeType === "swap" ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">From Token:</span>
                    <span className="font-medium">{selectedCrypto}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">To Token:</span>
                    <span className="font-medium">{targetCrypto}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Token:</span>
                  <span className="font-medium">{selectedCrypto}</span>
                </div>
              )}
              
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Amount:</span>
                <span className="font-medium">{amount} {selectedCrypto}</span>
              </div>
              
              {tradeType === "buy" && (
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Total Cost:</span>
                  <span className="font-medium">
                    ${(parseFloat(amount) * (prices.find(c => c.symbol === selectedCrypto)?.price || 0)).toLocaleString()}
                  </span>
                </div>
              )}
              
              {tradeType === "sell" && (
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Total Received:</span>
                  <span className="font-medium">
                    ${(parseFloat(amount) * (prices.find(c => c.symbol === selectedCrypto)?.price || 0)).toLocaleString()}
                  </span>
                </div>
              )}
              
              {tradeType === "swap" && (
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Estimated Receive:</span>
                  <span className="font-medium">
                    {targetCrypto && (
                      (parseFloat(amount) * 
                      (prices.find(c => c.symbol === selectedCrypto)?.price || 0) / 
                      (prices.find(c => c.symbol === targetCrypto)?.price || 1)).toFixed(6)
                    )} {targetCrypto}
                  </span>
                </div>
              )}
              
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Timestamp:</span>
                <span className="font-medium">{formatDate(new Date())}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Network Fee:</span>
                <span className="font-medium">0.001 ETH</span>
              </div>

              {!isValid && (
                <div className="mt-4 p-3 bg-destructive/10 rounded-lg text-destructive">
                  <p className="text-sm">{errorMessage}</p>
                </div>
              )}

              <div className="mt-4 p-3 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">
                  Please verify all details carefully. This transaction cannot be reversed once confirmed.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirm(false)}>
              Cancel
            </Button>
            <Button onClick={handleTrade} disabled={!isValid}>
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
