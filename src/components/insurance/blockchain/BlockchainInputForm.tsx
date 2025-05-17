
import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { RiskType, riskTypeNames } from "@/services/insurance/types";
import { DollarSign, Shield } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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
  setDuration,
}) => {
  return (
    <Card className="bg-white shadow-md">
      <CardContent className="space-y-4 pt-6">
        <div className="space-y-2">
          <label className="text-sm font-medium">Valor a proteger (USD)</label>
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="number"
              value={coverageAmount}
              onChange={(e) => setCoverageAmount(e.target.value)}
              className="pl-10"
              placeholder="Digite o valor que deseja proteger"
            />
          </div>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-medium">Tipo de Risco</label>
          <Select value={riskType} onValueChange={(value) => setRiskType(value as RiskType)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione o tipo de risco" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(riskTypeNames).map(([key, name]) => (
                <SelectItem key={key} value={key}>{name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <label className="text-sm font-medium">Duração</label>
          <Select 
            value={duration.toString()} 
            onValueChange={(value) => setDuration(parseInt(value))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione a duração" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={(30 * 24 * 60 * 60).toString()}>30 dias</SelectItem>
              <SelectItem value={(90 * 24 * 60 * 60).toString()}>90 dias</SelectItem>
              <SelectItem value={(180 * 24 * 60 * 60).toString()}>180 dias</SelectItem>
              <SelectItem value={(365 * 24 * 60 * 60).toString()}>1 ano</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
};
