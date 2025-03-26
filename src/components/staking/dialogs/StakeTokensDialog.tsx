
import React, { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useWallet } from "@/contexts/WalletContext";
import { CryptoDropdown } from "@/components/trading/quick-trade/CryptoDropdown";
import { useCryptoPrices } from "@/services/crypto/priceHooks";

interface StakeTokensDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedAsset: string;
  setSelectedAsset: (asset: string) => void;
}

// Stake pools with APY rates
const stakingPools = [
  { name: "ETH Staking", symbol: "ETH", apy: "8.5%", tvl: "$4.5M" },
  { name: "BTC Staking", symbol: "BTC", apy: "5.2%", tvl: "$12.1M" },
  { name: "SOL Staking", symbol: "SOL", apy: "12.8%", tvl: "$2.2M" },
];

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

  const handleSelectCrypto = (symbol: string) => {
    setSelectedAsset(symbol);
    setSearchQuery(symbol); // Define o texto do campo de busca para o símbolo selecionado
    setShowDropdown(false);
  };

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
      setSearchQuery(""); // Limpa o campo de busca
      onOpenChange(false);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to stake. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Quando o diálogo é aberto e já existe um ativo selecionado, mostra-o no campo de busca
  React.useEffect(() => {
    if (open && selectedAsset) {
      setSearchQuery(selectedAsset);
    } else if (!open) {
      setSearchQuery("");
    }
  }, [open, selectedAsset]);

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
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleStake}>
            Confirm Stake
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
