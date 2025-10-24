import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LiquidityPool } from "@/types/contracts";
import { dexService } from "@/services/contracts/dexService";
import { formatCurrency } from "@/utils/cryptoFormatters";
import { toast } from "sonner";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useNetwork } from "@/contexts/NetworkContext";

interface AddLiquidityDialogProps {
  open: boolean;
  onClose: () => void;
  pool: LiquidityPool;
  onSuccess: () => void;
}

export const AddLiquidityDialog: React.FC<AddLiquidityDialogProps> = ({
  open,
  onClose,
  pool,
  onSuccess
}) => {
  const [token0Amount, setToken0Amount] = useState("");
  const [token1Amount, setToken1Amount] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [token0Balance, setToken0Balance] = useState("0");
  const [token1Balance, setToken1Balance] = useState("0");
  const [loadingBalances, setLoadingBalances] = useState(false);
  
  // Get wallet and network info
  const { address: userAddress, signer } = useUnifiedWallet();
  const { currentNetwork } = useNetwork();

  // Calculate ratio based on pool reserves
  const currentRatio = parseFloat(pool.reserve1) / parseFloat(pool.reserve0);

  // Fetch real token balances
  React.useEffect(() => {
    const fetchBalances = async () => {
      if (!userAddress || !currentNetwork) {
        setToken0Balance("0");
        setToken1Balance("0");
        return;
      }
      
      setLoadingBalances(true);
      try {
        const { tokenMappingService } = await import('@/services/dex/tokenMappingService');
        const { TokenService } = await import('@/services/wallet/tokenService');
        
        // Get token addresses
        const token0Address = tokenMappingService.getTokenAddress(
          pool.token0.symbol, 
          currentNetwork.chainId
        );
        const token1Address = tokenMappingService.getTokenAddress(
          pool.token1.symbol, 
          currentNetwork.chainId
        );
        
        // Fetch balances (TokenService is a static class)
        const networkKey = currentNetwork.name.toLowerCase();
        const balance0 = await TokenService.getTokenBalance(
          token0Address, 
          userAddress, 
          networkKey
        );
        const balance1 = await TokenService.getTokenBalance(
          token1Address, 
          userAddress, 
          networkKey
        );
        
        setToken0Balance(balance0.balance);
        setToken1Balance(balance1.balance);
      } catch (error) {
        console.error('Error fetching balances:', error);
        // Keep zeros as fallback
      } finally {
        setLoadingBalances(false);
      }
    };
    
    if (open) {
      fetchBalances();
    }
  }, [pool, userAddress, currentNetwork, open]);

  const handleToken0Change = (value: string) => {
    setToken0Amount(value);
    if (value && !isNaN(parseFloat(value))) {
      const calculatedToken1 = (parseFloat(value) * currentRatio).toString();
      setToken1Amount(calculatedToken1);
    } else {
      setToken1Amount("");
    }
  };

  const handleToken1Change = (value: string) => {
    setToken1Amount(value);
    if (value && !isNaN(parseFloat(value))) {
      const calculatedToken0 = (parseFloat(value) / currentRatio).toString();
      setToken0Amount(calculatedToken0);
    } else {
      setToken0Amount("");
    }
  };

  const handleAddLiquidity = async () => {
    if (!token0Amount || !token1Amount) {
      toast.error("Please enter amounts for both tokens");
      return;
    }

    // Validate sufficient balances
    if (parseFloat(token0Amount) > parseFloat(token0Balance)) {
      toast.error(`Insufficient ${pool.token0.symbol} balance`);
      return;
    }
    
    if (parseFloat(token1Amount) > parseFloat(token1Balance)) {
      toast.error(`Insufficient ${pool.token1.symbol} balance`);
      return;
    }

    setIsLoading(true);
    try {
      const result = await dexService.addLiquidity(
        pool.token0.symbol,
        pool.token1.symbol,
        token0Amount,
        token1Amount,
        currentNetwork?.chainId
      );

      if (result.success) {
        toast.success(
          result.txHash 
            ? `Liquidity added! TX: ${result.txHash.slice(0, 10)}...` 
            : "Liquidity added successfully!"
        );
        onSuccess();
      } else {
        toast.error(result.error || "Failed to add liquidity");
      }
    } catch (error) {
      console.error("Add liquidity error:", error);
      toast.error("Failed to add liquidity");
    } finally {
      setIsLoading(false);
    }
  };

  const estimatedLPTokens = token0Amount && token1Amount 
    ? Math.sqrt(parseFloat(token0Amount) * parseFloat(token1Amount))
    : 0;

  const estimatedShare = estimatedLPTokens 
    ? (estimatedLPTokens / (parseFloat(pool.totalSupply) + estimatedLPTokens)) * 100
    : 0;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            Add Liquidity to {pool.token0.symbol}/{pool.token1.symbol}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Token 0 Input */}
          <div className="space-y-2">
            <Label htmlFor="token0Amount">
              {pool.token0.symbol} Amount
            </Label>
            <Input
              id="token0Amount"
              type="number"
              placeholder="0.0"
              value={token0Amount}
              onChange={(e) => handleToken0Change(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Balance: {loadingBalances ? "Loading..." : `${formatCurrency(parseFloat(token0Balance), 6)} ${pool.token0.symbol}`}
            </p>
          </div>

          {/* Token 1 Input */}
          <div className="space-y-2">
            <Label htmlFor="token1Amount">
              {pool.token1.symbol} Amount
            </Label>
            <Input
              id="token1Amount"
              type="number"
              placeholder="0.0"
              value={token1Amount}
              onChange={(e) => handleToken1Change(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Balance: {loadingBalances ? "Loading..." : `${formatCurrency(parseFloat(token1Balance), 6)} ${pool.token1.symbol}`}
            </p>
          </div>

          {/* Liquidity Details */}
          {token0Amount && token1Amount && (
            <div className="bg-accent/30 p-4 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">LP Tokens Received</span>
                <span className="font-medium">
                  {formatCurrency(estimatedLPTokens, 6)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Share of Pool</span>
                <span className="font-medium">
                  {estimatedShare.toFixed(4)}%
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Current Ratio</span>
                <span className="font-medium">
                  1 {pool.token0.symbol} = {formatCurrency(currentRatio, 2)} {pool.token1.symbol}
                </span>
              </div>
            </div>
          )}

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
              onClick={handleAddLiquidity}
              disabled={isLoading || !token0Amount || !token1Amount}
              className="flex-1"
            >
              {isLoading ? "Adding..." : "Add Liquidity"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};