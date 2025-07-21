
import React from "react";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { DollarSign, AlertCircle } from "lucide-react";
import { InsurancePool } from "@/services/insurance/types";
import { PoolSelectorCard } from "./PoolSelectorCard";

// Minimum contribution amount per token - just for the helper text
const MIN_CONTRIBUTION = {
  USDC: 100,
  USDT: 100,
  DAI: 100,
  ETH: 0.05,
  BTC: 0.001
};

interface P2PContributionFormProps {
  contributionAmount: string;
  setContributionAmount: (value: string) => void;
  selectedToken: string;
  setSelectedToken: (value: string) => void;
  lockPeriod: number;
  setLockPeriod: (value: number) => void;
  selectedPool: string;
  setSelectedPool: (value: string) => void;
  pools: InsurancePool[];
}

export const P2PContributionForm: React.FC<P2PContributionFormProps> = ({
  contributionAmount,
  setContributionAmount,
  selectedToken,
  setSelectedToken,
  lockPeriod,
  setLockPeriod,
  selectedPool,
  setSelectedPool,
  pools
}) => {
  // Check if amount is below minimum
  const isBelowMinimum = () => {
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount) || amount === 0) return false;
    
    const minAmount = MIN_CONTRIBUTION[selectedToken];
    if (!minAmount) return false;
    
    return amount < minAmount;
  };

  const selectedPoolData = pools.find(p => p.id === selectedPool);
  
  return (
    <div className="space-y-6 w-full">
      {/* Pool Selection */}
      <div className="space-y-3 w-full">
        <label className="text-sm font-medium">Escolher Pool de Seguro</label>
        <div className="grid gap-2">
          {pools.map((pool) => (
            <PoolSelectorCard
              key={pool.id}
              pool={pool}
              isSelected={selectedPool === pool.id}
              onClick={() => setSelectedPool(pool.id)}
            />
          ))}
        </div>
        {selectedPoolData && (
          <div className="bg-muted/30 p-3 rounded-lg">
            <p className="text-xs text-muted-foreground">
              Pool selecionado: <span className="font-medium text-foreground">{selectedPoolData.name}</span>
              {" • APY de "}
              <span className="font-medium text-green-600">{selectedPoolData.averageAPY}%</span>
            </p>
          </div>
        )}
      </div>

      <div className="space-y-2 w-full">
        <label className="text-sm font-medium">Valor da Contribuição</label>
        <div className="relative w-full">
          <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="number"
            value={contributionAmount}
            onChange={(e) => setContributionAmount(e.target.value)}
            className={`pl-10 w-full min-h-[44px] ${isBelowMinimum() ? 'border-red-500' : ''}`}
            placeholder="Digite o valor da sua contribuição"
          />
        </div>
        {isBelowMinimum() && (
          <div className="text-red-500 text-xs flex items-center mt-1">
            <AlertCircle className="h-3 w-3 mr-1 flex-shrink-0" />
            <span>Mínimo de {MIN_CONTRIBUTION[selectedToken]} {selectedToken} necessário</span>
          </div>
        )}
      </div>
      
      <div className="space-y-2 w-full">
        <label className="text-sm font-medium">Token</label>
        <Select 
          value={selectedToken} 
          onValueChange={(value) => {
            setSelectedToken(value);
            // Reset amount if needed to avoid validation issues between different tokens
            if (parseFloat(contributionAmount) < MIN_CONTRIBUTION[value]) {
              setContributionAmount("");
            }
          }}
        >
          <SelectTrigger className="w-full min-h-[44px]">
            <SelectValue placeholder="Selecione o token" />
          </SelectTrigger>
          <SelectContent className="z-[9999] max-h-[200px] overflow-y-auto">
            <SelectItem value="USDC" className="text-sm">
              USDC (min. {MIN_CONTRIBUTION.USDC})
            </SelectItem>
            <SelectItem value="USDT" className="text-sm">
              USDT (min. {MIN_CONTRIBUTION.USDT})
            </SelectItem>
            <SelectItem value="DAI" className="text-sm">
              DAI (min. {MIN_CONTRIBUTION.DAI})
            </SelectItem>
            <SelectItem value="ETH" className="text-sm">
              ETH (min. {MIN_CONTRIBUTION.ETH})
            </SelectItem>
            <SelectItem value="BTC" className="text-sm">
              BTC (min. {MIN_CONTRIBUTION.BTC})
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      <div className="space-y-4 w-full">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium">Período de Bloqueio</label>
          <span className="text-sm text-muted-foreground">{lockPeriod} dias</span>
        </div>
        <div className="px-2">
          <Slider
            value={[lockPeriod]}
            min={30}
            max={365}
            step={30}
            onValueChange={(values) => setLockPeriod(values[0])}
            className="py-4 w-full"
          />
        </div>
        <div className="flex justify-between text-sm text-muted-foreground px-2">
          <span>1 mês</span>
          <span>12 meses</span>
        </div>
      </div>
    </div>
  );
};
