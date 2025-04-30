import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/contexts/WalletContext";
import { StakingPosition } from "@/types/wallet";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { Skeleton } from "@/components/ui/skeleton";
import { Coins } from "lucide-react";
import { formatStakingNumber, updateAllStakingRewards } from "@/services/crypto/stakingYieldService";

interface StakingPositionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onWithdraw: (position: StakingPosition) => void;
  onStake: () => void;
}

export const StakingPositionsDialog: React.FC<StakingPositionsDialogProps> = ({
  open,
  onOpenChange,
  onWithdraw,
  onStake
}) => {
  const { stakingPositions } = useWallet();
  const { prices, isLoading } = useCryptoPrices();
  const [imageLoading, setImageLoading] = useState<Record<string, boolean>>({});
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);
  const [updatedPositions, setUpdatedPositions] = useState<StakingPosition[]>([]);

  // Update rewards calculation every minute
  useEffect(() => {
    if (!open || !stakingPositions || stakingPositions.length === 0) {
      return;
    }
    
    // Initial calculation
    setUpdatedPositions(updateAllStakingRewards(stakingPositions));
    
    // Set up interval for regular updates
    const intervalId = setInterval(() => {
      setUpdatedPositions(updateAllStakingRewards(stakingPositions));
    }, 60000); // Update every minute
    
    return () => clearInterval(intervalId);
  }, [open, stakingPositions]);

  // Highlight newly added positions
  useEffect(() => {
    const handleNewPosition = (event: Event) => {
      // Wait for the position to be added to the stakingPositions array
      setTimeout(() => {
        // Find the newest position (assuming the last one added has the largest ID as it uses timestamp)
        if (stakingPositions && stakingPositions.length > 0) {
          const newestPosition = stakingPositions.reduce((newest, current) => 
            parseInt(current.id) > parseInt(newest.id) ? current : newest
          );
          setLastAddedId(newestPosition.id);
          
          // Clear the highlight after 3 seconds
          setTimeout(() => {
            setLastAddedId(null);
          }, 3000);
        }
      }, 500);
    };
    
    window.addEventListener('staking-position-created', handleNewPosition as EventListener);
    
    return () => {
      window.removeEventListener('staking-position-created', handleNewPosition as EventListener);
    };
  }, [stakingPositions]);

  // Handle image loading state
  const handleImageLoad = (symbol: string) => {
    setImageLoading(prev => ({ ...prev, [symbol]: false }));
  };

  const handleImageError = (symbol: string) => {
    setImageLoading(prev => ({ ...prev, [symbol]: false }));
  };

  // Get image URL for a token
  const getTokenImage = (symbol: string) => {
    const priceData = prices?.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
    return priceData?.image || null;
  };

  // Calculate the current USD value of the staked amount
  const calculateUsdValue = (symbol: string, amount: number) => {
    const priceData = prices?.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
    return priceData ? amount * priceData.price : 0;
  };

  // Find the updated position with calculated rewards
  const getUpdatedPosition = (id: string) => {
    return updatedPositions.find(p => p.id === id) || 
           stakingPositions.find(p => p.id === id);
  };

  // Calculate how long the position has been staked
  const calculateStakingDuration = (startDate: string) => {
    const start = new Date(startDate);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Minhas Posições de Staking</DialogTitle>
        </DialogHeader>
        <div className="py-4">
          <div className="space-y-4">
            {stakingPositions && stakingPositions.length > 0 ? (
              stakingPositions.map((position) => {
                // Get position with updated rewards
                const updatedPosition = updatedPositions.find(p => p.id === position.id) || position;
                const rewards = updatedPosition?.rewards || position.rewards;
                const stakingDays = calculateStakingDuration(position.startDate);
                
                return (
                  <div 
                    key={position.id} 
                    className={`p-4 ${lastAddedId === position.id ? 'bg-primary/10 border border-primary/30' : 'bg-muted'} rounded-lg transition-all duration-300`}
                  >
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 relative">
                          {(!getTokenImage(position.asset) || imageLoading[position.asset] !== false) && (
                            <div className="absolute inset-0">
                              <Skeleton className="w-8 h-8 rounded-full" />
                            </div>
                          )}
                          {getTokenImage(position.asset) && (
                            <img
                              src={getTokenImage(position.asset)}
                              alt={position.asset}
                              className="w-8 h-8 rounded-full object-contain"
                              style={{ opacity: imageLoading[position.asset] === false ? 1 : 0 }}
                              onLoad={() => handleImageLoad(position.asset)}
                              onError={() => handleImageError(position.asset)}
                            />
                          )}
                        </div>
                        <div>
                          <h3 className="font-medium">{position.asset}</h3>
                          <div className="text-xs text-muted-foreground">
                            ${formatStakingNumber(calculateUsdValue(position.asset, position.amount), 2)} USD
                          </div>
                        </div>
                      </div>
                      <span className="text-success">{formatStakingNumber(position.apy)}% APY</span>
                    </div>
                    <div className="mt-2 flex justify-between text-sm text-muted-foreground">
                      <span>Valor: {formatStakingNumber(position.amount)} {position.asset}</span>
                      <span>Ganhos: {formatStakingNumber(rewards)} {position.asset}</span>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      Tempo em staking: {stakingDays} dias
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="w-full"
                        onClick={() => onWithdraw(position)}
                      >
                        Sacar & Reclamar Ganhos
                      </Button>
                    </div>
                    {lastAddedId === position.id && (
                      <div className="mt-2 text-xs text-center text-primary">
                        Posição recém-criada
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="text-center p-4">
                <div className="flex justify-center mb-3">
                  <Coins className="h-12 w-12 text-muted-foreground/50" />
                </div>
                <p className="text-muted-foreground">Você não tem posições de staking ativas.</p>
                <Button 
                  variant="outline"
                  className="mt-4"
                  onClick={onStake}
                >
                  Começar a Fazer Staking
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
