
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
}

export const P2PContributionForm: React.FC<P2PContributionFormProps> = ({
  contributionAmount,
  setContributionAmount,
  selectedToken,
  setSelectedToken,
  lockPeriod,
  setLockPeriod
}) => {
  // Check if amount is below minimum
  const isBelowMinimum = () => {
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount) || amount === 0) return false;
    
    const minAmount = MIN_CONTRIBUTION[selectedToken];
    if (!minAmount) return false;
    
    return amount < minAmount;
  };
  
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium">Valor da Contribuição</label>
        <div className="relative">
          <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="number"
            value={contributionAmount}
            onChange={(e) => setContributionAmount(e.target.value)}
            className={`pl-10 ${isBelowMinimum() ? 'border-red-500' : ''}`}
            placeholder="Digite o valor da sua contribuição"
          />
        </div>
        {isBelowMinimum() && (
          <div className="text-red-500 text-xs flex items-center mt-1">
            <AlertCircle className="h-3 w-3 mr-1" />
            <span>Mínimo de {MIN_CONTRIBUTION[selectedToken]} {selectedToken} necessário</span>
          </div>
        )}
      </div>
      
      <div className="space-y-2">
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
          <SelectTrigger>
            <SelectValue placeholder="Selecione o token" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="USDC">USDC (min. {MIN_CONTRIBUTION.USDC})</SelectItem>
            <SelectItem value="USDT">USDT (min. {MIN_CONTRIBUTION.USDT})</SelectItem>
            <SelectItem value="DAI">DAI (min. {MIN_CONTRIBUTION.DAI})</SelectItem>
            <SelectItem value="ETH">ETH (min. {MIN_CONTRIBUTION.ETH})</SelectItem>
            <SelectItem value="BTC">BTC (min. {MIN_CONTRIBUTION.BTC})</SelectItem>
          </SelectContent>
        </Select>
      </div>
      
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium">Período de Bloqueio</label>
          <span className="text-sm text-muted-foreground">{lockPeriod} dias</span>
        </div>
        <Slider
          value={[lockPeriod]}
          min={30}
          max={365}
          step={30}
          onValueChange={(values) => setLockPeriod(values[0])}
          className="py-4"
        />
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>1 mês</span>
          <span>12 meses</span>
        </div>
      </div>
    </div>
  );
};
