
import React, { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/WalletContext";
import { CryptoDropdown } from "../components/CryptoDropdown";
import { CryptoDisplay } from "../components/CryptoDisplay";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { stakingConfig } from "../config";
import { Wallet } from "lucide-react";

interface StakeTokensDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedAsset: string;
  setSelectedAsset: (asset: string) => void;
}

export const StakeTokensDialog: React.FC<StakeTokensDialogProps> = ({
  open,
  onOpenChange,
  selectedAsset,
  setSelectedAsset
}) => {
  const [amount, setAmount] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const { assets, createStakingPosition } = useWallet();
  const { prices, isLoading } = useCryptoPrices();

  // Get the maximum available amount for the selected asset
  const maxAvailableAmount = selectedAsset 
    ? assets.find(asset => asset.symbol.toUpperCase() === selectedAsset.toUpperCase())?.amount || 0
    : 0;

  // Filter available cryptocurrencies based on staking config
  const filteredCryptos = prices
    ? prices
        .filter(crypto => 
          stakingConfig.stakingPools.some(pool => pool.symbol.toUpperCase() === crypto.symbol.toUpperCase())
        )
        .filter(crypto => 
          searchQuery === "" || 
          crypto.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (crypto.name && crypto.name.toLowerCase().includes(searchQuery.toLowerCase()))
        )
    : [];

  const handleSelectCrypto = (symbol: string) => {
    setSelectedAsset(symbol);
    setShowDropdown(false);
    // Reset amount when changing asset
    setAmount("");
  };

  // Reset dropdown state when dialog opens/closes
  useEffect(() => {
    if (open) {
      if (selectedAsset) {
        setSearchQuery(selectedAsset);
      } else {
        // Auto-select first available asset that user has
        const userAsset = assets.find(asset => 
          stakingConfig.stakingPools.some(pool => pool.symbol.toUpperCase() === asset.symbol.toUpperCase()) &&
          asset.amount > 0
        );
        
        if (userAsset) {
          setSelectedAsset(userAsset.symbol);
          setSearchQuery(userAsset.symbol);
        } else if (stakingConfig.stakingPools.length > 0) {
          // Default to first staking pool if user has no eligible assets
          setSelectedAsset(stakingConfig.stakingPools[0].symbol);
          setSearchQuery(stakingConfig.stakingPools[0].symbol);
        }
      }
    } else {
      setSearchQuery("");
      setShowDropdown(false);
      setAmount("");
    }
  }, [open, selectedAsset, assets]);

  // Handle clicks outside the dropdown to close it
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleStake = async () => {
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
    
    if (numAmount > maxAvailableAmount) {
      toast({
        title: "Error",
        description: `You only have ${maxAvailableAmount} ${selectedAsset} available`,
        variant: "destructive",
      });
      return;
    }
    
    // Find the APY for the selected asset
    const pool = stakingConfig.stakingPools.find(p => p.symbol.toUpperCase() === selectedAsset.toUpperCase());
    const apy = pool ? parseFloat(pool.apy.replace('%', '')) : 5.0; // Default APY if not found
    
    try {
      // Create staking position - this will also deduct from wallet
      await createStakingPosition(selectedAsset, numAmount, apy);
      
      // Immediately update positions dialog to show new position
      const event = new CustomEvent('staking-position-created', {
        detail: { 
          symbol: selectedAsset, 
          amount: numAmount, 
          apy: apy,
          timestamp: Date.now() 
        }
      });
      window.dispatchEvent(event);
      
      toast({
        title: "Success",
        description: `Successfully staked ${numAmount} ${selectedAsset} at ${apy}% APY`,
      });
      
      setAmount("");
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to stake. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Function to change selected asset
  const handleChangeAsset = () => {
    setShowDropdown(true);
  };

  // Helper function to get crypto name
  const getCryptoName = (symbol: string) => {
    const pool = stakingConfig.stakingPools.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
    return pool?.name || symbol;
  };
  
  // Function to set max amount
  const handleSetMaxAmount = () => {
    if (maxAvailableAmount > 0) {
      setAmount(maxAvailableAmount.toString());
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Stake Tokens</DialogTitle>
          <DialogDescription>
            Enter the amount of tokens you want to stake to earn rewards.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <div className="space-y-4">
            <div className="space-y-2" ref={dropdownRef}>
              <label className="text-sm font-medium">Select Asset</label>
              {showDropdown ? (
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
              ) : (
                <CryptoDisplay
                  selectedCrypto={selectedAsset}
                  getCryptoName={getCryptoName}
                  prices={prices || []}
                  placeholderText="Select an asset to stake"
                  onChangeClick={handleChangeAsset}
                />
              )}
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium">Amount to Stake</label>
                {selectedAsset && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Wallet className="h-3 w-3" /> Available: {maxAvailableAmount.toFixed(6)} {selectedAsset}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Enter amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="flex-1"
                />
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  className="whitespace-nowrap"
                  onClick={handleSetMaxAmount}
                >
                  Max
                </Button>
              </div>
            </div>
            {selectedAsset && (
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm">
                  Estimated APY: {stakingConfig.stakingPools.find(p => p.symbol.toUpperCase() === selectedAsset.toUpperCase())?.apy || "5.0%"}
                </p>
                {parseFloat(amount) > 0 && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Annual reward: ~{(parseFloat(amount) * 
                      (parseFloat(stakingConfig.stakingPools.find(p => p.symbol.toUpperCase() === selectedAsset.toUpperCase())?.apy.replace('%', '') || "5") / 100)
                    ).toFixed(6)} {selectedAsset}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleStake} 
            disabled={!selectedAsset || !amount || parseFloat(amount) <= 0 || parseFloat(amount) > maxAvailableAmount}
          >
            Confirm Stake
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
