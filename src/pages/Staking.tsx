
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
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
              <p className="text-sm text-muted-foreground">
                Configure a testnet para testar staking sem usar tokens reais
              </p>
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
