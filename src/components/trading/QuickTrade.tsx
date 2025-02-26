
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
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Search, ArrowDownUp } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const QuickTrade = () => {
  const [amount, setAmount] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [tradeType, setTradeType] = useState<"buy" | "sell" | "swap">("buy");
  const [selectedCrypto, setSelectedCrypto] = useState("");
  const [targetCrypto, setTargetCrypto] = useState("");
  const { toast } = useToast();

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

  return (
    <Card className="p-4">
      <Tabs defaultValue="trade" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-4">
          <TabsTrigger value="trade">Quick Trade</TabsTrigger>
          <TabsTrigger value="swap">Swap</TabsTrigger>
        </TabsList>

        <TabsContent value="trade">
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search for any cryptocurrency..."
                className="pl-9"
                value={selectedCrypto}
                onChange={(e) => setSelectedCrypto(e.target.value)}
              />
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
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="From (Token)"
                className="pl-9"
                value={selectedCrypto}
                onChange={(e) => setSelectedCrypto(e.target.value)}
              />
            </div>

            <div className="flex justify-center">
              <Button variant="ghost" size="icon">
                <ArrowDownUp className="h-4 w-4" />
              </Button>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="To (Token)"
                className="pl-9"
                value={targetCrypto}
                onChange={(e) => setTargetCrypto(e.target.value)}
              />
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
