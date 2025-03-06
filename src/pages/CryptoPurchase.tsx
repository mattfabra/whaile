
import { useNavigate, useParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from "react";
import { ArrowLeft, TrendingUp, TrendingDown, BarChart3 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useCryptoPrice } from "@/services/cryptoService";

const cryptoInfo = {
  BTC: { name: "Bitcoin", symbol: "BTC" },
  ETH: { name: "Ethereum", symbol: "ETH" },
  SOL: { name: "Solana", symbol: "SOL" },
  AVAX: { name: "Avalanche", symbol: "AVAX" },
  MATIC: { name: "Polygon", symbol: "MATIC" },
  BNB: { name: "BNB", symbol: "BNB" },
};

const CryptoPurchase = () => {
  const { symbol } = useParams<{ symbol: string }>();
  const navigate = useNavigate();
  const [amount, setAmount] = useState("");
  const { toast } = useToast();
  const { price: cryptoPrice, isLoading } = useCryptoPrice(symbol || "BTC");
  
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

  const totalPrice = Number(amount) * (cryptoPrice?.price || 0);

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
            {isLoading ? (
              <div className="h-16 flex items-center justify-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center mb-2">
                  <p className="text-sm text-muted-foreground">Current Price</p>
                  <div className="flex items-center">
                    {(cryptoPrice?.change24h || 0) >= 0 ? (
                      <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
                    )}
                    <span className={`text-sm font-medium ${(cryptoPrice?.change24h || 0) >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                      {cryptoPrice?.change24h.toFixed(2)}%
                    </span>
                  </div>
                </div>
                <p className="text-2xl font-bold">${cryptoPrice?.price.toLocaleString()}</p>
                <div className="text-xs text-muted-foreground mt-2 flex items-center">
                  <BarChart3 className="h-3 w-3 mr-1" />
                  <span>24h Vol: ${(cryptoPrice?.volume24h || 0).toLocaleString()}</span>
                </div>
              </>
            )}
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
            className="w-full bg-success hover:bg-success/90"
            onClick={handlePurchase}
            disabled={!amount || Number(amount) <= 0 || isLoading}
          >
            Buy {crypto.symbol}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default CryptoPurchase;
