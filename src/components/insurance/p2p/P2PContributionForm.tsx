
import React from "react";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { DollarSign } from "lucide-react";
import { InsurancePool } from "@/services/insurance/types";

interface P2PContributionFormProps {
  pools: InsurancePool[];
  selectedPool: string;
  setSelectedPool: (pool: string) => void;
  contributionAmount: string;
  setContributionAmount: (amount: string) => void;
  selectedToken: string;
  setSelectedToken: (token: string) => void;
}

export const P2PContributionForm: React.FC<P2PContributionFormProps> = ({
  pools = [], // Fornece um array vazio como fallback
  selectedPool,
  setSelectedPool,
  contributionAmount,
  setContributionAmount,
  selectedToken,
  setSelectedToken
}) => {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium">Selecione o Pool</label>
        <Select value={selectedPool} onValueChange={setSelectedPool}>
          <SelectTrigger>
            <SelectValue placeholder="Selecione o pool" />
          </SelectTrigger>
          <SelectContent>
            {pools.map(pool => (
              <SelectItem key={pool.id} value={pool.id}>
                {pool.name} (APY: {pool.averageAPY.toFixed(1)}%)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Token</label>
          <Select value={selectedToken} onValueChange={setSelectedToken}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o token" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="USDC">USDC</SelectItem>
              <SelectItem value="DAI">DAI</SelectItem>
              <SelectItem value="USDT">USDT</SelectItem>
              <SelectItem value="BTC">BTC</SelectItem>
              <SelectItem value="ETH">ETH</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-medium">Valor da contribuição</label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="number"
              value={contributionAmount}
              onChange={(e) => setContributionAmount(e.target.value)}
              className="pl-10"
              placeholder="Digite o valor"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
