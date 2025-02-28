
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Coins, TrendingUp, Lock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

export const StakingCard = () => {
  const [amount, setAmount] = useState("");
  const [showStakeDialog, setShowStakeDialog] = useState(false);
  const [showPositionsDialog, setShowPositionsDialog] = useState(false);
  const [showClaimDialog, setShowClaimDialog] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<{name: string, staked: string, earned: string, apy: string} | null>(null);
  const { toast } = useToast();

  const handleStake = () => {
    if (!amount) {
      toast({
        title: "Error",
        description: "Please enter an amount to stake",
        variant: "destructive",
      });
      return;
    }
    
    toast({
      title: "Success",
      description: `Successfully staked ${amount} tokens`,
    });
    setAmount("");
    setShowStakeDialog(false);
  };
  
  const handleClaimRewards = () => {
    if (!selectedPosition) return;
    
    toast({
      title: "Success",
      description: `Successfully claimed ${selectedPosition.earned} in rewards`,
    });
    setShowClaimDialog(false);
  };

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl md:text-2xl font-semibold">Staking & Farming</h2>
        <Button variant="outline" size="sm" onClick={() => setShowPositionsDialog(true)}>
          <Coins className="h-4 w-4 mr-2" />
          My Positions
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-4 bg-muted/50">
          <h3 className="font-medium mb-2">Available Pools</h3>
          <div className="space-y-4">
            {[
              { name: "ETH-USDT LP", apy: "12.5%", tvl: "$2.5M" },
              { name: "BTC-ETH LP", apy: "8.2%", tvl: "$4.1M" },
              { name: "SOL Staking", apy: "6.8%", tvl: "$1.2M" },
            ].map((pool, i) => (
              <div key={i} className="flex items-center justify-between p-2 bg-background rounded-lg">
                <div>
                  <p className="font-medium">{pool.name}</p>
                  <p className="text-sm text-muted-foreground">TVL: {pool.tvl}</p>
                </div>
                <div className="text-right">
                  <p className="text-success font-medium">{pool.apy} APY</p>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="mt-1"
                    onClick={() => setShowStakeDialog(true)}
                  >
                    Stake
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Dialog open={showStakeDialog} onOpenChange={setShowStakeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stake Tokens</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Amount to Stake</label>
                <Input
                  type="number"
                  placeholder="Enter amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  Estimated APY: 12.5%
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowStakeDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleStake}>
              Confirm Stake
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showPositionsDialog} onOpenChange={setShowPositionsDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>My Staking Positions</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              {[
                { name: "ETH-USDT LP", staked: "1,200", earned: "45.20", apy: "12.5%" },
                { name: "SOL Staking", staked: "800", earned: "12.80", apy: "6.8%" },
              ].map((position, i) => (
                <div key={i} className="p-4 bg-muted rounded-lg">
                  <div className="flex justify-between items-center">
                    <h3 className="font-medium">{position.name}</h3>
                    <span className="text-success">{position.apy} APY</span>
                  </div>
                  <div className="mt-2 flex justify-between text-sm text-muted-foreground">
                    <span>Staked: ${position.staked}</span>
                    <span>Earned: ${position.earned}</span>
                  </div>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="mt-3 w-full"
                    onClick={() => {
                      setSelectedPosition(position);
                      setShowClaimDialog(true);
                      setShowPositionsDialog(false);
                    }}
                  >
                    Claim Rewards
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showClaimDialog} onOpenChange={setShowClaimDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Claim Rewards</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-medium">{selectedPosition?.name}</h3>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Available Rewards:</span>
                    <span className="font-medium">${selectedPosition?.earned}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Staked Amount:</span>
                    <span className="font-medium">${selectedPosition?.staked}</span>
                  </div>
                </div>
              </div>
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  You are about to claim your earned rewards. This will reset your reward counter but won't affect your staked amount.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowClaimDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleClaimRewards}>
              Confirm Claim
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
