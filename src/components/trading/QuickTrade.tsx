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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Search } from "lucide-react";

export const QuickTrade = () => {
  const [amount, setAmount] = useState("");
  const [crypto, setCrypto] = useState("BTC");
  const [showConfirm, setShowConfirm] = useState(false);
  const [tradeType, setTradeType] = useState<"buy" | "sell">("buy");
  const { toast } = useToast();

  const handleTrade = () => {
    toast({
      title: "Trade Successful",
      description: `Successfully ${tradeType === "buy" ? "bought" : "sold"} ${amount} ${crypto}`,
    });
    setShowConfirm(false);
    setAmount("");
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-2xl font-semibold">Quick Trade</h2>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search for any cryptocurrency..."
          className="pl-9"
        />
      </div>

      <div className="space-y-4">
        <div className="flex gap-2">
          <Select defaultValue="BTC" onValueChange={(value) => setCrypto(value)}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="BTC">Bitcoin</SelectItem>
              <SelectItem value="ETH">Ethereum</SelectItem>
              <SelectItem value="SOL">Solana</SelectItem>
            </SelectContent>
          </Select>
          
          <Input 
            type="number" 
            placeholder="Amount" 
            className="flex-1"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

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

      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm {tradeType === "buy" ? "Purchase" : "Sale"}</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-2">
            <p className="text-sm font-medium">Transaction Details:</p>
            <div className="bg-muted p-4 rounded-lg space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Type:</span>
                <span className="font-medium capitalize">{tradeType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount:</span>
                <span className="font-medium">{amount} {crypto}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowConfirm(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleTrade}
              className={tradeType === "buy" ? "bg-success hover:bg-success-hover" : "bg-danger hover:bg-danger-hover"}
            >
              Confirm {tradeType === "buy" ? "Purchase" : "Sale"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
