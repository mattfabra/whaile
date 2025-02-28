
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useState, useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { Search, ArrowDownUp } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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

  const cryptocurrencies = [
    { symbol: "BTC", name: "Bitcoin", price: "$50,213.25" },
    { symbol: "ETH", name: "Ethereum", price: "$2,964.50" },
    { symbol: "BNB", name: "Binance Coin", price: "$412.36" },
    { symbol: "SOL", name: "Solana", price: "$101.42" },
    { symbol: "ADA", name: "Cardano", price: "$0.59" },
    { symbol: "XRP", name: "Ripple", price: "$0.53" },
    { symbol: "DOGE", name: "Dogecoin", price: "$0.12" },
    { symbol: "DOT", name: "Polkadot", price: "$6.30" },
    { symbol: "AVAX", name: "Avalanche", price: "$35.24" },
    { symbol: "MATIC", name: "Polygon", price: "$0.85" },
  ];

  const filteredCryptos = cryptocurrencies.filter(
    (crypto) => 
      crypto.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      crypto.symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredTargetCryptos = cryptocurrencies.filter(
    (crypto) => 
      crypto.name.toLowerCase().includes(targetSearchQuery.toLowerCase()) || 
      crypto.symbol.toLowerCase().includes(targetSearchQuery.toLowerCase())
  );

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

  const handleTrade = () => {
    toast({
      title: "Trade Successful",
      description: tradeType === "swap" 
        ? `Successfully swapped ${amount} ${selectedCrypto} to ${targetCrypto}`
        : `Successfully ${tradeType === "buy" ? "bought" : "sold"} ${amount} ${selectedCrypto}`,
    });
    setShowConfirm(false);
    setAmount("");
    setSelectedCrypto("");
    setTargetCrypto("");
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
                    {filteredCryptos.length > 0 ? (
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
                            <span className="text-muted-foreground text-sm">{crypto.name}</span>
                          </div>
                          <span className="text-sm">{crypto.price}</span>
                        </div>
                      ))
                    ) : (
                      <div className="p-2 text-muted-foreground text-center">No cryptocurrencies found</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-muted/30 p-2 rounded-md">
              {selectedCrypto ? (
                <div className="flex justify-between items-center">
                  <div>
                    <span className="font-medium">{selectedCrypto}</span>
                    <span className="text-muted-foreground text-sm ml-2">
                      {cryptocurrencies.find(c => c.symbol === selectedCrypto)?.name}
                    </span>
                  </div>
                  <span>{cryptocurrencies.find(c => c.symbol === selectedCrypto)?.price}</span>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center">Select a cryptocurrency</p>
              )}
            </div>

            <Input 
              type="number" 
              placeholder="Amount" 
              className="flex-1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-2">
              <Button 
                className="bg-success hover:bg-success-hover"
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
                className="bg-danger hover:bg-danger-hover"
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
                    {filteredCryptos.length > 0 ? (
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
                            <span className="text-muted-foreground text-sm">{crypto.name}</span>
                          </div>
                          <span className="text-sm">{crypto.price}</span>
                        </div>
                      ))
                    ) : (
                      <div className="p-2 text-muted-foreground text-center">No cryptocurrencies found</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-muted/30 p-2 rounded-md">
              {selectedCrypto ? (
                <div className="flex justify-between items-center">
                  <div>
                    <span className="font-medium">{selectedCrypto}</span>
                    <span className="text-muted-foreground text-sm ml-2">
                      {cryptocurrencies.find(c => c.symbol === selectedCrypto)?.name}
                    </span>
                  </div>
                  <span>{cryptocurrencies.find(c => c.symbol === selectedCrypto)?.price}</span>
                </div>
              ) : (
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
                    {filteredTargetCryptos.length > 0 ? (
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
                            <span className="text-muted-foreground text-sm">{crypto.name}</span>
                          </div>
                          <span className="text-sm">{crypto.price}</span>
                        </div>
                      ))
                    ) : (
                      <div className="p-2 text-muted-foreground text-center">No cryptocurrencies found</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-muted/30 p-2 rounded-md">
              {targetCrypto ? (
                <div className="flex justify-between items-center">
                  <div>
                    <span className="font-medium">{targetCrypto}</span>
                    <span className="text-muted-foreground text-sm ml-2">
                      {cryptocurrencies.find(c => c.symbol === targetCrypto)?.name}
                    </span>
                  </div>
                  <span>{cryptocurrencies.find(c => c.symbol === targetCrypto)?.price}</span>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center">Select to token</p>
              )}
            </div>

            <Input 
              type="number" 
              placeholder="Amount" 
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />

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
                <span className="font-medium">{amount}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Timestamp:</span>
                <span className="font-medium">{formatDate(new Date())}</span>
              </div>

              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Network Fee:</span>
                <span className="font-medium">0.001 ETH</span>
              </div>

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
            <Button onClick={handleTrade}>
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
