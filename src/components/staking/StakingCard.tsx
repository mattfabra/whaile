
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Coins, Wallet } from "lucide-react";
import { useWallet } from "@/contexts/WalletContext";
import { StakingPosition } from "@/types/wallet";
import { StakingPools } from "./StakingPools";
import { StakingBenefits } from "./StakingBenefits";
import { StakeTokensDialog } from "./dialogs/StakeTokensDialog";
import { StakingPositionsDialog } from "./dialogs/StakingPositionsDialog";
import { WithdrawStakingDialog } from "./dialogs/WithdrawStakingDialog";
import { StakingNetworkAlert } from "./StakingNetworkAlert";
import { WalletConnectButton } from "../blockchain/WalletConnectButton";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";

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
  const [showClaimDialog, setShowClaimDialog] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<StakingPosition | null>(null);
  const [selectedAsset, setSelectedAsset] = useState("");
  const { stakingPositions } = useWallet();
  const { isConnected } = useWalletConnection();

  // Always render the full version, even in dialog mode
  return (
    <Card className="p-4">
      {showAlert && <StakingNetworkAlert />}
      
      <div className="flex flex-wrap items-center justify-between mb-4 gap-2">
        <h2 className="text-xl md:text-2xl font-semibold">Staking & Farming</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowPositionsDialog(true)}>
            <Coins className="h-4 w-4 mr-2" />
            Minhas Posições
          </Button>
          <WalletConnectButton variant="outline" size="sm" />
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
        onWithdraw={(position) => {
          setSelectedPosition(position);
          setShowClaimDialog(true);
          setShowPositionsDialog(false);
        }}
        onStake={() => {
          setShowPositionsDialog(false);
          setShowStakeDialog(true);
        }}
      />

      <WithdrawStakingDialog
        open={showClaimDialog}
        onOpenChange={setShowClaimDialog}
        selectedPosition={selectedPosition}
        onCancel={() => {
          setShowClaimDialog(false);
          setShowPositionsDialog(true);
        }}
      />
    </Card>
  );
};
