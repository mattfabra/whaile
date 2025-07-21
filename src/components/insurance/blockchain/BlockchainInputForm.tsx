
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
import { RiskType, riskTypeNames } from "@/services/insurance/types";
import { Slider } from "@/components/ui/slider";

interface BlockchainInputFormProps {
  coverageAmount: string;
  setCoverageAmount: (value: string) => void;
  riskType: RiskType;
  setRiskType: (value: RiskType) => void;
  duration: number;
  setDuration: (value: number) => void;
}

export const BlockchainInputForm: React.FC<BlockchainInputFormProps> = ({
  coverageAmount,
  setCoverageAmount,
  riskType,
  setRiskType,
  duration,
  setDuration
}) => {
  // Filtered risk types - exclude 'other' and 'multipleRisks'
  const filteredRiskTypes = Object.entries(riskTypeNames).filter(
    ([key]) => key !== 'other' && key !== 'multipleRisks' && key !== 'marketManipulation' && key !== 'nftTheft'
  );
  
  return (
    <div className="space-y-4 w-full">
      <div className="space-y-2 w-full">
        <label className="text-sm font-medium">Valor a proteger (USD)</label>
        <div className="relative w-full">
          <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="number"
            value={coverageAmount}
            onChange={(e) => setCoverageAmount(e.target.value)}
            className="pl-10 w-full min-h-[44px]"
            placeholder="Digite o valor que deseja proteger"
          />
        </div>
      </div>
      
      <div className="space-y-2 w-full">
        <label className="text-sm font-medium">Tipo de Risco</label>
        <Select 
          value={riskType} 
          onValueChange={(value) => setRiskType(value as RiskType)}
        >
          <SelectTrigger className="w-full min-h-[44px]">
            <SelectValue placeholder="Selecione o tipo de risco" />
          </SelectTrigger>
          <SelectContent className="z-[9999] max-h-[200px] overflow-y-auto">
            {filteredRiskTypes.map(([key, name]) => (
              <SelectItem key={key} value={key} className="text-sm">
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      <div className="space-y-4 w-full">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium">Duração da Cobertura</label>
          <span className="text-sm text-muted-foreground">{duration} dias</span>
        </div>
        <div className="px-2">
          <Slider
            value={[duration]}
            min={30}
            max={365}
            step={30}
            onValueChange={(values) => setDuration(values[0])}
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
