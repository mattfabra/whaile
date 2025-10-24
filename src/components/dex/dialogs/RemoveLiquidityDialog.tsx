import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { LiquidityPool } from "@/types/contracts";
import { dexService } from "@/services/contracts/dexService";
import { formatCurrency } from "@/utils/cryptoFormatters";
import { toast } from "sonner";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useNetwork } from "@/contexts/NetworkContext";

interface RemoveLiquidityDialogProps {
  open: boolean;
  onClose: () => void;
  pool: LiquidityPool;
  onSuccess: () => void;
}

export const RemoveLiquidityDialog: React.FC<RemoveLiquidityDialogProps> = ({
  open,
  onClose,
  pool,
  onSuccess
}) => {
  const [percentage, setPercentage] = useState([25]);
  const [isLoading, setIsLoading] = useState(false);
  const [realLPBalance, setRealLPBalance] = useState<string | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(false);

  // Get wallet and network info
  const { address: userAddress } = useUnifiedWallet();
  const { currentNetwork } = useNetwork();

  // Use real LP balance if available, otherwise fallback to Supabase
  const userLPBalance = parseFloat(realLPBalance ?? pool.myLiquidity ?? "0");

  // Fetch real LP balance
  React.useEffect(() => {
    const fetchLPBalance = async () => {
      if (!userAddress || !pool || !currentNetwork) {
        setRealLPBalance(null);
        return;
      }
      
      setLoadingBalance(true);
      try {
        const { tokenMappingService } = await import('@/services/dex/tokenMappingService');
        const { whaileContractsService } = await import('@/services/contracts/whaileContracts');
        
        const token0Address = tokenMappingService.getTokenAddress(
          pool.token0.symbol, 
          currentNetwork.chainId
        );
        const token1Address = tokenMappingService.getTokenAddress(
          pool.token1.symbol, 
          currentNetwork.chainId
        );
        
        const lpBalance = await whaileContractsService.getLPBalance(
          token0Address,
          token1Address,
          userAddress
        );
        
        setRealLPBalance(lpBalance);
      } catch (error) {
        console.error('Error fetching LP balance:', error);
        setRealLPBalance(pool.myLiquidity || "0"); // Fallback to Supabase
      } finally {
        setLoadingBalance(false);
      }
    };
    
    if (open) {
      fetchLPBalance();
    }
  }, [pool, userAddress, currentNetwork, open]);
  const lpToRemove = (userLPBalance * percentage[0]) / 100;
  
  // Calculate estimated token amounts to receive
  const poolShare = userLPBalance / parseFloat(pool.totalSupply);
  const token0ToReceive = (parseFloat(pool.reserve0) * poolShare * percentage[0]) / 100;
  const token1ToReceive = (parseFloat(pool.reserve1) * poolShare * percentage[0]) / 100;

  const handleRemoveLiquidity = async () => {
    if (lpToRemove <= 0) {
      toast.error("Please enter a valid amount to remove");
      return;
    }

    setIsLoading(true);
    try {
      const result = await dexService.removeLiquidity(
        pool.id,
        lpToRemove.toString(),
        currentNetwork?.chainId
      );

      if (result.success) {
        toast.success(
          result.txHash 
            ? `Liquidity removed! TX: ${result.txHash.slice(0, 10)}...` 
            : "Liquidity removed successfully!"
        );
        onSuccess();
      } else {
        toast.error(result.error || "Failed to remove liquidity");
      }
    } catch (error) {
      console.error("Remove liquidity error:", error);
      toast.error("Failed to remove liquidity");
    } finally {
      setIsLoading(false);
    }
  };

  const quickPercentages = [25, 50, 75, 100];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Remove Liquidity from {pool.token0.symbol}/{pool.token1.symbol}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Percentage Selection */}
          <div className="space-y-4">
            <Label>Amount to Remove</Label>
            
            <div className="space-y-4">
              <div className="text-center">
                <span className="text-3xl font-bold">{percentage[0]}%</span>
              </div>
              
              <Slider
                value={percentage}
                onValueChange={setPercentage}
                max={100}
                min={1}
                step={1}
                className="w-full"
              />
              
              <div className="flex justify-between space-x-2">
                {quickPercentages.map((percent) => (
                  <Button
                    key={percent}
                    variant="outline"
                    size="sm"
                    onClick={() => setPercentage([percent])}
                    className="flex-1"
                  >
                    {percent}%
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* LP Token Details */}
          <div className="space-y-2">
            <Label>LP Tokens to Remove</Label>
            <Input
              type="number"
              value={lpToRemove.toFixed(6)}
              readOnly
              className="bg-muted"
            />
            <p className="text-xs text-muted-foreground">
              Available: {loadingBalance ? "Loading..." : `${formatCurrency(userLPBalance, 6)} LP tokens`}
            </p>
          </div>

          {/* Expected Tokens */}
          <div className="bg-accent/30 p-4 rounded-lg space-y-3">
            <h4 className="font-medium">You will receive:</h4>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{pool.token0.symbol}</span>
                <span className="font-medium">
                  {formatCurrency(token0ToReceive, 6)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{pool.token1.symbol}</span>
                <span className="font-medium">
                  {formatCurrency(token1ToReceive, 2)}
                </span>
              </div>
            </div>
            <div className="pt-2 border-t">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Estimated Value</span>
                <span className="font-medium">
                  ${formatCurrency(token0ToReceive * 3400 + token1ToReceive, 2)}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleRemoveLiquidity}
              disabled={isLoading || lpToRemove <= 0}
              className="flex-1"
            >
              {isLoading ? "Removing..." : "Remove Liquidity"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};