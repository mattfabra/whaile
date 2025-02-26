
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
  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");
  const { toast } = useToast();

  const handleTrade = () => {
    toast({
      title: "Trade Successful",
      description: `Successfully ${tradeType === "buy" ? "bought" : "sold"} ${amount} crypto`,
    });
    setShowConfirm(false);
    setAmount("");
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
                  setTradeType("buy");
                  setShowConfirm(true);
                }}
              >
                Buy
              </Button>
              <Button 
                className="bg-danger hover:bg-danger-hover"
                onClick={() => {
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
              />
            </div>

            <Input 
              type="number" 
              placeholder="Amount" 
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />

            <Button className="w-full">
              Swap Tokens
            </Button>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm {tradeType === "buy" ? "Purchase" : "Sale"}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">Amount:</p>
              <p className="text-lg font-semibold">{amount}</p>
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
