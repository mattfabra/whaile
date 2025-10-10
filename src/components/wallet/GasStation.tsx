import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useNetwork } from "@/contexts/NetworkContext";
import { TransactionService } from "@/services/wallet/transactionService";
import { Fuel, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function GasStation() {
  const { currentNetwork, currentNetworkKey } = useNetwork();
  const [gasPrice, setGasPrice] = useState<string>("0");
  const [loading, setLoading] = useState(false);

  const fetchGasPrice = async () => {
    setLoading(true);
    try {
      const fees = await TransactionService.getGasFees(currentNetworkKey);
      const price = fees.maxFeePerGas || fees.gasPrice || "0";
      setGasPrice(parseFloat(price).toFixed(2));
    } catch (error) {
      console.error("Error fetching gas price:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGasPrice();
    const interval = setInterval(fetchGasPrice, 15000); // Update every 15s
    return () => clearInterval(interval);
  }, [currentNetwork]);

  const getGasLevel = (price: number) => {
    if (price < 20) return { level: "low", icon: TrendingDown, color: "text-green-500" };
    if (price < 50) return { level: "medium", icon: Minus, color: "text-yellow-500" };
    return { level: "high", icon: TrendingUp, color: "text-red-500" };
  };

  const gasLevel = getGasLevel(parseFloat(gasPrice));
  const GasIcon = gasLevel.icon;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Fuel className="h-4 w-4" />
          <span className={gasLevel.color}>{gasPrice} Gwei</span>
          <GasIcon className={`h-3 w-3 ${gasLevel.color}`} />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-semibold">Gas Prices</h4>
            <Badge variant={
              gasLevel.level === "low" ? "default" :
              gasLevel.level === "medium" ? "secondary" : "destructive"
            }>
              {gasLevel.level.toUpperCase()}
            </Badge>
          </div>

          <Card>
            <CardContent className="pt-6">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <TrendingDown className="h-4 w-4 text-green-500" />
                    <span className="text-sm">Slow</span>
                  </div>
                  <span className="font-medium">
                    {(parseFloat(gasPrice) * 0.8).toFixed(2)} Gwei
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Minus className="h-4 w-4 text-yellow-500" />
                    <span className="text-sm">Normal</span>
                  </div>
                  <span className="font-medium">{gasPrice} Gwei</span>
                </div>

                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-red-500" />
                    <span className="text-sm">Fast</span>
                  </div>
                  <span className="font-medium">
                    {(parseFloat(gasPrice) * 1.2).toFixed(2)} Gwei
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <p className="text-xs text-muted-foreground">
            Network: {currentNetwork.name} • Updates every 15s
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}
