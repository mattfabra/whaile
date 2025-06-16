
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { Coins } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { StakingPosition } from "@/types/wallet";
import { StakingPools } from "./StakingPools";
import { StakeTokensDialog } from "./dialogs/StakeTokensDialog";
import { StakingPositionsDialog } from "./dialogs/StakingPositionsDialog";
import { WithdrawStakingDialog } from "./dialogs/WithdrawStakingDialog";
import { StakingNetworkAlert } from "./StakingNetworkAlert";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { StakingProvider } from "@/contexts/StakingContext";

interface StakingCardProps {
  isInDialog?: boolean;
  showAlert?: boolean;
}

export const StakingCard = ({ 
  isInDialog = false, 
  showAlert = true
}: StakingCardProps) => {
  const [showStakeDialog, setShowStakeDialog] = useState(false);
  const [showPositionsDialog, setShowPositionsDialog] = useState(false);
  const [showWithdrawDialog, setShowWithdrawDialog] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<StakingPosition | null>(null);
  const [selectedAsset, setSelectedAsset] = useState("");
  const { stakingPositions, assets } = useWallet();
  const { isConnected } = useWalletConnection();

  console.log("Current staking positions:", stakingPositions);

  // NOVO: Listen for AI chat staking dialog events
  useEffect(() => {
    const handleOpenStakingDialog = (event: CustomEvent) => {
      console.log("🎯 AI triggered staking dialog:", event.detail);
      const { asset, amount, lockPeriod, apy } = event.detail;
      
      setSelectedAsset(asset);
      setShowStakeDialog(true);
      
      // Pré-preencher o dialog com os dados (seria necessário modificar o StakeTokensDialog para aceitar esses props)
      // Por agora, apenas abrimos o dialog com o asset selecionado
    };

    window.addEventListener('open-staking-dialog', handleOpenStakingDialog as EventListener);
    
    return () => {
      window.removeEventListener('open-staking-dialog', handleOpenStakingDialog as EventListener);
    };
  }, []);

  // Listen for new staking position creation events and show the positions dialog
  useEffect(() => {
    const handleNewPosition = () => {
      console.log("New staking position created event received");
      // Short delay to ensure state is updated before showing dialog
      setTimeout(() => {
        setShowStakeDialog(false);
        setShowPositionsDialog(true);
      }, 300);
    };

    window.addEventListener('staking-position-created', handleNewPosition);
    
    return () => {
      window.removeEventListener('staking-position-created', handleNewPosition);
    };
  }, []);

  // Listen for position withdrawal events
  useEffect(() => {
    const handlePositionWithdrawn = () => {
      console.log("Staking position withdrawn event received");
      // Close the withdraw dialog and show positions dialog after a withdrawal
      setShowWithdrawDialog(false);
      setSelectedPosition(null);
      setTimeout(() => {
        setShowPositionsDialog(true);
      }, 300);
    };

    window.addEventListener('staking-position-withdrawn', handlePositionWithdrawn);
    
    return () => {
      window.removeEventListener('staking-position-withdrawn', handlePositionWithdrawn);
    };
  }, []);

  const handleWithdraw = (amount: number) => {
    console.log("Withdrawal completed:", amount);
    // Close withdraw dialog and refresh positions
    setShowWithdrawDialog(false);
    setSelectedPosition(null);
    setTimeout(() => {
      setShowPositionsDialog(true);
    }, 500);
  };

  const handleOpenWithdrawDialog = (position: StakingPosition) => {
    console.log("Opening withdraw dialog for position:", position.id);
    setSelectedPosition(position);
    setShowPositionsDialog(false);
    setShowWithdrawDialog(true);
  };

  return (
    <StakingProvider>
      <Card className="p-4">
        {showAlert && <StakingNetworkAlert />}
        
        <div className="flex flex-wrap items-center justify-between mb-4 gap-2">
          <h2 className="text-xl md:text-2xl font-semibold">Staking & Farming</h2>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowPositionsDialog(true)}
              className="flex items-center"
            >
              <Coins className="h-4 w-4 mr-2" />
              {stakingPositions && stakingPositions.length > 0 
                ? `My Positions (${stakingPositions.length})` 
                : "My Positions"}
            </Button>
          </div>
        </div>

        <div className="grid gap-6">
          <StakingPools 
            onStake={(symbol) => {
              setSelectedAsset(symbol);
              setShowStakeDialog(true);
            }} 
          />
        </div>

        <StakeTokensDialog
          open={showStakeDialog}
          onOpenChange={setShowStakeDialog}
          selectedAsset={selectedAsset}
          setSelectedAsset={setSelectedAsset}
        />

        <StakingPositionsDialog
          open={showPositionsDialog}
          onOpenChange={setShowPositionsDialog}
          onWithdraw={handleOpenWithdrawDialog}
          onStake={() => {
            setShowPositionsDialog(false);
            setShowStakeDialog(true);
          }}
        />

        <WithdrawStakingDialog
          position={selectedPosition}
          open={showWithdrawDialog}
          onOpenChange={setShowWithdrawDialog}
          onWithdraw={handleWithdraw}
        />
      </Card>
    </StakingProvider>
  );
};
