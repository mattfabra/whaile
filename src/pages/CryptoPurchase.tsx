
import { useNavigate, useParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const cryptoInfo = {
  BTC: { name: "Bitcoin", price: 42000, symbol: "BTC" },
  ETH: { name: "Ethereum", price: 2800, symbol: "ETH" },
  SOL: { name: "Solana", price: 98, symbol: "SOL" },
  AVAX: { name: "Avalanche", price: 35, symbol: "AVAX" },
  MATIC: { name: "Polygon", price: 0.85, symbol: "MATIC" },
  BNB: { name: "BNB", price: 310, symbol: "BNB" },
};

const CryptoPurchase = () => {
  const { symbol } = useParams<{ symbol: string }>();
  const navigate = useNavigate();
  const [amount, setAmount] = useState("");
  const { toast } = useToast();
  
  const crypto = cryptoInfo[symbol as keyof typeof cryptoInfo];
  
  if (!crypto) {
    return (
      <div className="container mx-auto p-4">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
        <Card className="p-4">
          <h2 className="text-2xl font-semibold mb-4">Cryptocurrency not found</h2>
        </Card>
      </div>
    );
  }

  const totalPrice = Number(amount) * crypto.price;

  const handlePurchase = () => {
    toast({
      title: "Purchase Successful",
      description: `Successfully bought ${amount} ${crypto.symbol}`,
    });
    navigate(-1);
  };

  return (
    <div className="container mx-auto p-4">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>

      <Card className="p-4">
        <h2 className="text-2xl font-semibold mb-4">Buy {crypto.name}</h2>
        
        <div className="space-y-6">
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Current Price</p>
            <p className="text-2xl font-bold">${crypto.price.toLocaleString()}</p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Amount to Buy</label>
            <Input
              type="number"
              placeholder={`Amount in ${crypto.symbol}`}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            {amount && (
              <p className="text-sm text-muted-foreground">
                Total: ${totalPrice.toLocaleString()}
              </p>
            )}
          </div>

          <Button 
            className="w-full bg-success hover:bg-success-hover"
            onClick={handlePurchase}
            disabled={!amount || Number(amount) <= 0}
          >
            Buy {crypto.symbol}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default CryptoPurchase;
