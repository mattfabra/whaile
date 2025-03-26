
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { StakingBenefits } from "@/components/staking/StakingBenefits";
import { StakingPools } from "@/components/staking/StakingPools";
import { StakingNetworkAlert } from "@/components/staking/StakingNetworkAlert";
import { StakingCard } from "@/components/staking/StakingCard";
import { TestnetConfig } from "@/components/staking/TestnetConfig";

const Staking = () => {
  const navigate = useNavigate();
  const [showTestnetConfig, setShowTestnetConfig] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("");

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(-1);
  };

  const handleStake = (symbol: string) => {
    setSelectedAsset(symbol);
    // Adicione aqui qualquer lógica adicional necessária para staking
    console.log(`Staking ${symbol}`);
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
        <StakingNetworkAlert />
        
        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2 space-y-6">
            <StakingCard />
            <StakingPools 
              onStake={handleStake} 
              isCompact={false}
            />
          </div>
          
          <div className="space-y-6">
            <StakingBenefits />
            
            <Card className="p-4 border border-border">
              <h3 className="text-lg font-medium mb-2">Testar em Testnet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Configure a testnet para testar staking sem usar tokens reais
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
            </Card>
          </div>
        </div>
      </main>

      {showTestnetConfig && (
        <TestnetConfig 
          open={showTestnetConfig} 
          onOpenChange={setShowTestnetConfig} 
        />
      )}
    </div>
  );
};

export default Staking;
