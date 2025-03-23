import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState, useEffect, useRef } from "react";
import { Coins, TrendingUp, Lock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/WalletContext";
import { StakingPosition } from "@/types/wallet";
import { CryptoDropdown } from "../trading/quick-trade/CryptoDropdown";
import { useCryptoPrices } from "@/services/crypto/priceHooks";

export const StakingCard = () => {
  const [amount, setAmount] = useState("");
  const [showStakeDialog, setShowStakeDialog] = useState(false);
  const [showPositionsDialog, setShowPositionsDialog] = useState(false);
  const [showClaimDialog, setShowClaimDialog] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<StakingPosition | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("");
  const { toast } = useToast();
  const { assets, stakingPositions, createStakingPosition, withdrawStaking } = useWallet();
  const { prices, isLoading } = useCryptoPrices();
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Stake pools with APY rates
  const stakingPools = [
    { name: "ETH Staking", symbol: "ETH", apy: "8.5%", tvl: "$4.5M" },
    { name: "BTC Staking", symbol: "BTC", apy: "5.2%", tvl: "$12.1M" },
    { name: "SOL Staking", symbol: "SOL", apy: "12.8%", tvl: "$2.2M" },
  ];

  // Filter available cryptocurrencies
  const filteredCryptos = prices
    ? prices
        .filter(crypto => 
          crypto.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (crypto.name && crypto.name.toLowerCase().includes(searchQuery.toLowerCase()))
        )
        .filter(crypto => 
          assets.some(asset => asset.symbol === crypto.symbol && asset.amount > 0)
        )
    : [];

  const handleStake = () => {
    if (!amount || !selectedAsset) {
      toast({
        title: "Error",
        description: "Please select an asset and enter an amount to stake",
        variant: "destructive",
      });
      return;
    }
    
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast({
        title: "Error",
        description: "Please enter a valid positive amount",
        variant: "destructive",
      });
      return;
    }
    
    // Find the APY for the selected asset
    const pool = stakingPools.find(p => p.symbol === selectedAsset);
    const apy = pool ? parseFloat(pool.apy.replace('%', '')) : 5.0; // Default APY if not found
    
    try {
      createStakingPosition(selectedAsset, numAmount, apy);
      
      toast({
        title: "Success",
        description: `Successfully staked ${numAmount} ${selectedAsset} at ${apy}% APY`,
      });
      
      setAmount("");
      setSelectedAsset("");
      setShowStakeDialog(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to stake. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  const handleWithdrawStaking = () => {
    if (!selectedPosition) return;
    
    try {
      withdrawStaking(selectedPosition.id, selectedPosition.amount);
      
      toast({
        title: "Success",
        description: `Successfully withdrawn ${selectedPosition.amount} ${selectedPosition.asset} from staking`,
      });
      
      setShowClaimDialog(false);
      setSelectedPosition(null);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to withdraw. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleSelectCrypto = (symbol: string) => {
    setSelectedAsset(symbol);
    setSearchQuery("");
    setShowDropdown(false);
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
            {stakingPools.map((pool, i) => (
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
                    onClick={() => {
                      setSelectedAsset(pool.symbol);
                      setShowStakeDialog(true);
                    }}
                  >
                    Stake
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
        
        <Card className="p-4 bg-muted/50">
          <h3 className="font-medium mb-2">Staking Benefits</h3>
          <div className="space-y-3">
            <div className="flex items-start">
              <TrendingUp className="h-5 w-5 mr-2 text-success mt-0.5" />
              <div>
                <p className="font-medium">Earn Passive Income</p>
                <p className="text-sm text-muted-foreground">Receive rewards for holding your assets</p>
              </div>
            </div>
            <div className="flex items-start">
              <Lock className="h-5 w-5 mr-2 text-primary mt-0.5" />
              <div>
                <p className="font-medium">Network Security</p>
                <p className="text-sm text-muted-foreground">Support blockchain validation and governance</p>
              </div>
            </div>
            <div className="flex items-start">
              <Coins className="h-5 w-5 mr-2 text-amber-500 mt-0.5" />
              <div>
                <p className="font-medium">Compound Returns</p>
                <p className="text-sm text-muted-foreground">Stake rewards to increase your holdings</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Dialog open={showStakeDialog} onOpenChange={setShowStakeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stake Tokens</DialogTitle>
            <DialogDescription>
              Enter the amount of tokens you want to stake to earn rewards.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Asset</label>
                <CryptoDropdown
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  showDropdown={showDropdown}
                  setShowDropdown={setShowDropdown}
                  dropdownRef={dropdownRef}
                  isLoading={isLoading}
                  filteredCryptos={filteredCryptos}
                  onSelectCrypto={handleSelectCrypto}
                  placeholder="Select an asset to stake"
                />
                {selectedAsset && (
                  <p className="text-sm">
                    Selected: <span className="font-medium">{selectedAsset}</span>
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Amount to Stake</label>
                <Input
                  type="number"
                  placeholder="Enter amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              {selectedAsset && (
                <div className="bg-muted p-3 rounded-lg">
                  <p className="text-sm">
                    Estimated APY: {stakingPools.find(p => p.symbol === selectedAsset)?.apy || "5.0%"}
                  </p>
                </div>
              )}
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
              {stakingPositions && stakingPositions.length > 0 ? (
                stakingPositions.map((position, i) => (
                  <div key={i} className="p-4 bg-muted rounded-lg">
                    <div className="flex justify-between items-center">
                      <h3 className="font-medium">{position.asset} Staking</h3>
                      <span className="text-success">{position.apy}% APY</span>
                    </div>
                    <div className="mt-2 flex justify-between text-sm text-muted-foreground">
                      <span>Staked: {position.amount} {position.asset}</span>
                      <span>Rewards: {position.rewards.toFixed(6)} {position.asset}</span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="w-full"
                        onClick={() => {
                          setSelectedPosition(position);
                          setShowClaimDialog(true);
                          setShowPositionsDialog(false);
                        }}
                      >
                        Withdraw & Claim
                      </Button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center p-4">
                  <p className="text-muted-foreground">You don't have any active staking positions.</p>
                  <Button 
                    variant="outline"
                    className="mt-2"
                    onClick={() => {
                      setShowPositionsDialog(false);
                      setShowStakeDialog(true);
                    }}
                  >
                    Start Staking
                  </Button>
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showClaimDialog} onOpenChange={setShowClaimDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Withdraw Staking Position</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4">
              {selectedPosition && (
                <div className="p-4 bg-muted rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-medium">{selectedPosition.asset} Staking</h3>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Staked Amount:</span>
                      <span className="font-medium">{selectedPosition.amount} {selectedPosition.asset}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Earned Rewards:</span>
                      <span className="font-medium">{selectedPosition.rewards.toFixed(6)} {selectedPosition.asset}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">APY:</span>
                      <span className="font-medium">{selectedPosition.apy}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Start Date:</span>
                      <span className="font-medium">{new Date(selectedPosition.startDate).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              )}
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">
                  You are about to withdraw your entire staked amount and claim all accumulated rewards.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setShowClaimDialog(false);
                setShowPositionsDialog(true);
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleWithdrawStaking}>
              Confirm Withdrawal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
