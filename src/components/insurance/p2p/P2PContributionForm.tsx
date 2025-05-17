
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
import { DollarSign } from "lucide-react";
import { InsurancePool } from "@/services/insurance/types";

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
            className="pl-10"
            placeholder="Digite o valor da sua contribuição"
          />
        </div>
      </div>
      
      <div className="space-y-2">
        <label className="text-sm font-medium">Token</label>
        <Select 
          value={selectedToken} 
          onValueChange={setSelectedToken}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecione o token" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="USDC">USDC</SelectItem>
            <SelectItem value="USDT">USDT</SelectItem>
            <SelectItem value="DAI">DAI</SelectItem>
            <SelectItem value="ETH">ETH</SelectItem>
            <SelectItem value="BTC">BTC</SelectItem>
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
