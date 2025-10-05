
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { StakingNetworkAlert } from "@/components/staking/StakingNetworkAlert";
import { StakingCard } from "@/components/staking/StakingCard";
import { TestnetConfig } from "@/components/staking/TestnetConfig";
import { useLocalWallet } from "@/contexts/LocalWalletContext";
import { useWallet } from "@/contexts/WalletContext";

const Staking = () => {
  const navigate = useNavigate();
  const [showTestnetConfig, setShowTestnetConfig] = useState(false);
  const { isLocked, hasWallet } = useLocalWallet();
  const isConnected = !isLocked && hasWallet;
  const { assets } = useWallet();

  // Filter staking-compatible assets
  const stakingAssets = assets.filter(asset => 
    ["BTC", "ETH", "USDT", "SOL", "ADA", "AVAX", "DOT", "MATIC"].includes(asset.symbol.toUpperCase())
  );

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const urlParams = new URLSearchParams(window.location.search);
    const fromSource = urlParams.get('from');
    
    if (fromSource === 'cryptomarket') {
      navigate('/?openCryptoMarket=true');
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button
        variant="ghost"
        onClick={handleBack}
        className="mb-6"
        size="sm"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <main className="grid gap-6">
        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-9 space-y-6">
            <StakingCard showAlert={true} />
          </div>
          
          <div className="md:col-span-3">
            <div className="space-y-4">
              <div className="bg-muted rounded-lg p-4">
                <h3 className="font-medium mb-2">Wallet Connection</h3>
                {isConnected ? (
                  <div className="text-sm text-muted-foreground mb-3">
                    Your wallet is connected. You can stake your tokens directly from your wallet balance.
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground mb-3">
                    Connect your wallet to stake tokens from your external wallet.
                  </div>
                )}
              </div>
              
              {stakingAssets.length > 0 && (
                <div className="bg-muted rounded-lg p-4">
                  <h3 className="font-medium mb-2">Your Staking Assets</h3>
                  <div className="space-y-2">
                    {stakingAssets.map((asset, index) => (
                      <div key={index} className="flex justify-between items-center text-sm">
                        <span>{asset.symbol}</span>
                        <span>{asset.amount.toFixed(4)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="bg-muted rounded-lg p-4">
                <h3 className="font-medium mb-2">Testing Mode</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Configure testnet to test staking without using real tokens
                </p>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setShowTestnetConfig(true);
                  }}
                  className="w-full"
                >
                  Configurar Testnet
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {showTestnetConfig && (
        <TestnetConfig 
          onOpenChange={setShowTestnetConfig} 
        />
      )}
    </div>
  );
};

export default Staking;
