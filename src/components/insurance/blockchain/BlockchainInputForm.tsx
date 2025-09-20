import React from "react";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { RiskType, riskTypeNames } from "@/services/insurance/types";
import { Shield, AlertTriangle, Zap, Bug, Plane, Coins } from "lucide-react";
import { Asset } from "@/types/wallet";

interface BlockchainInputFormProps {
  coverageAmount: string;
  setCoverageAmount: (value: string) => void;
  riskType: RiskType;
  setRiskType: (value: RiskType) => void;
  duration: number;
  setDuration: (value: number) => void;
  paymentAsset: string;
  setPaymentAsset: (value: string) => void;
  availableAssets: Asset[];
  selectedPaymentAsset?: Asset;
  currentBalance: number;
  formatNumber: (num: number) => string;
}

const riskTypeOptions: { value: RiskType; label: string; icon: React.ReactNode; description: string }[] = [
  {
    value: "smartContract",
    label: "Smart Contract",
    icon: <Bug className="h-4 w-4" />,
    description: "Protege contra bugs e vulnerabilidades em smart contracts"
  },
  {
    value: "oracleFailure",
    label: "Oracle Failure",
    icon: <Zap className="h-4 w-4" />,
    description: "Protege contra falhas de oráculos de preços"
  },
  {
    value: "privateKeyLoss",
    label: "Private Key Loss",
    icon: <Shield className="h-4 w-4" />,
    description: "Protege contra perda de chaves privadas"
  },
  {
    value: "flightDelay",
    label: "Flight Delay",
    icon: <Plane className="h-4 w-4" />,
    description: "Protege contra atrasos de voos"
  }
];

const durationOptions = [
  { value: 30, label: "30 dias" },
  { value: 60, label: "60 dias" },
  { value: 90, label: "90 dias" },
  { value: 180, label: "6 meses" },
  { value: 365, label: "1 ano" }
];

export const BlockchainInputForm: React.FC<BlockchainInputFormProps> = ({
  coverageAmount,
  setCoverageAmount,
  riskType,
  setRiskType,
  duration,
  setDuration,
  paymentAsset,
  setPaymentAsset,
  availableAssets,
  selectedPaymentAsset,
  currentBalance,
  formatNumber
}) => {
  const handleCoverageAmountChange = (value: string) => {
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setCoverageAmount(value);
    }
  };
  
  const handleMaxClick = () => {
    setCoverageAmount(currentBalance.toString());
  };
  
  const selectedRiskType = riskTypeOptions.find(opt => opt.value === riskType);
  const selectedDuration = durationOptions.find(opt => opt.value === duration);
  
  return (
    <div className="space-y-6 pb-4">
      {/* Payment Asset Selection */}
      <div className="space-y-2">
        <Label>Pagar com</Label>
        <Select value={paymentAsset} onValueChange={setPaymentAsset}>
          <SelectTrigger>
            <SelectValue placeholder="Selecione a moeda para pagamento" />
          </SelectTrigger>
          <SelectContent className="z-[9999] max-h-[200px] overflow-y-auto">
            {availableAssets.map((asset) => (
              <SelectItem key={asset.symbol} value={asset.symbol} className="text-sm">
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center space-x-2">
                    <Coins className="h-4 w-4" />
                    <span>{asset.symbol}</span>
                    <span className="text-muted-foreground">({asset.name})</span>
                  </div>
                  <span className="text-xs text-muted-foreground ml-2">
                    {formatNumber(asset.amount)}
                  </span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        {selectedPaymentAsset && (
          <div className="rounded-lg bg-muted/50 p-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Saldo disponível ({selectedPaymentAsset.symbol})</span>
              <span className="font-medium">{formatNumber(selectedPaymentAsset.amount)}</span>
            </div>
          </div>
        )}
      </div>
      
      <Separator />
      
      {/* Coverage Amount */}
      <div className="space-y-2">
        <Label htmlFor="coverage-amount">Valor da cobertura (USD)</Label>
        <div className="relative">
          <Input
            id="coverage-amount"
            type="text"
            placeholder="0.00"
            value={coverageAmount}
            onChange={(e) => handleCoverageAmountChange(e.target.value)}
            className="pr-16"
          />
          <Button
            variant="ghost"
            size="sm"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-6 px-2 text-xs"
            onClick={handleMaxClick}
          >
            Máx
          </Button>
        </div>
      </div>
      
      {/* Risk Type Selection */}
      <div className="space-y-2">
        <Label>Tipo de risco</Label>
        <Select value={riskType} onValueChange={(value: RiskType) => setRiskType(value)}>
          <SelectTrigger>
            <SelectValue placeholder="Selecione o tipo de risco" />
          </SelectTrigger>
          <SelectContent className="z-[9999] max-h-[200px] overflow-y-auto">
            {riskTypeOptions.map((option) => (
              <SelectItem key={option.value} value={option.value} className="text-sm">
                <div className="flex items-center space-x-2">
                  {option.icon}
                  <span>{option.label}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        {selectedRiskType && (
          <p className="text-xs text-muted-foreground">
            {selectedRiskType.description}
          </p>
        )}
      </div>
      
      {/* Duration Selection */}
      <div className="space-y-2">
        <Label>Duração da cobertura</Label>
        <Select value={duration.toString()} onValueChange={(value) => setDuration(parseInt(value))}>
          <SelectTrigger>
            <SelectValue placeholder="Selecione a duração" />
          </SelectTrigger>
          <SelectContent className="z-[9999] max-h-[200px] overflow-y-auto">
            {durationOptions.map((option) => (
              <SelectItem key={option.value} value={option.value.toString()}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};