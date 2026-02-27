import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Badge } from "@/components/ui/badge";
import { Shield, AlertTriangle, Zap, Bug } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCryptoInsurance } from "@/hooks/useCryptoInsurance";
import { RiskType } from "@/services/insurance/types";

interface CryptoInsuranceDialogProps {
  token: string;
  open: boolean;
  onClose: () => void;
  initialData?: {
    coverageAmount?: number;
    riskType?: string;
    duration?: number;
    token?: string;
  };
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
    icon: <AlertTriangle className="h-4 w-4" />,
    description: "Protege contra atrasos de voos"
  }
];

const durationOptions = [
  { value: 7, label: "7 dias" },
  { value: 30, label: "30 dias" },
  { value: 90, label: "90 dias" },
  { value: 180, label: "6 meses" },
  { value: 365, label: "1 ano" }
];

export function CryptoInsuranceDialog({
  token,
  open,
  onClose,
  initialData
}: CryptoInsuranceDialogProps) {
  const {
    coverageAmount,
    setCoverageAmount,
    riskType,
    setRiskType,
    duration,
    setDuration,
    loading,
    currentBalance,
    currentBalanceSymbol,
    premiumDetails,
    canPurchase,
    handlePurchase,
    formatNumber,
    maxCoverageUSD,
    cryptoEquivalent,
    hasSufficientCrypto,
    hasSufficientForPremium,
    premiumInCrypto,
    tokenPrice
  } = useCryptoInsurance(token, onClose);
  
  // Apply initial data when dialog opens
  React.useEffect(() => {
    if (open && initialData) {
      if (initialData.coverageAmount) {
        setCoverageAmount(initialData.coverageAmount.toString());
      }
      if (initialData.riskType) {
        setRiskType(initialData.riskType as any);
      }
      if (initialData.duration) {
        setDuration(initialData.duration);
      }
    }
  }, [open, initialData, setCoverageAmount, setRiskType, setDuration]);
  
  const handleCoverageAmountChange = (value: string) => {
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      setCoverageAmount(value);
    }
  };
  
  const handleMaxClick = () => {
    setCoverageAmount(maxCoverageUSD.toFixed(2));
  };
  
  const selectedRiskType = riskTypeOptions.find(opt => opt.value === riskType);
  const selectedDuration = durationOptions.find(opt => opt.value === duration);
  const insufficientForPremium = !hasSufficientForPremium && premiumDetails.total > 0;
  const insufficientCrypto = !hasSufficientCrypto && parseFloat(coverageAmount || "0") > 0;
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[95vh] flex flex-col overflow-hidden">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center space-x-2">
            <Shield className="h-5 w-5" />
            <span>Seguro DeFi - {token}</span>
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="flex-1 overflow-y-auto pr-4">
          <div className="space-y-4 pb-8">
            {/* Balance Info */}
            <div className="rounded-lg bg-muted/50 p-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Saldo disponível</span>
                <span className="font-medium">{formatNumber(currentBalance)} {currentBalanceSymbol}</span>
              </div>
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
                  className={insufficientCrypto ? "border-destructive" : ""}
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
              {/* Crypto Equivalent */}
              {coverageAmount && parseFloat(coverageAmount) > 0 && tokenPrice > 0 && (
                <p className="text-xs text-muted-foreground">
                  ≈ {formatNumber(cryptoEquivalent)} {currentBalanceSymbol}
                </p>
              )}
            </div>
            
            {/* Risk Type Selection */}
            <div className="space-y-2">
              <Label>Tipo de risco</Label>
              <Select value={riskType} onValueChange={(value: RiskType) => setRiskType(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o tipo de risco" />
                </SelectTrigger>
                <SelectContent>
                  {riskTypeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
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
                <SelectContent>
                  {durationOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value.toString()}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Premium Breakdown */}
            {coverageAmount && parseFloat(coverageAmount) > 0 && (
              <div className="rounded-lg bg-primary/5 border border-primary/20 p-3">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Detalhes do prêmio</span>
                    <Badge variant="secondary">
                      {selectedDuration?.label}
                    </Badge>
                  </div>
                  
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Prêmio base (5%)</span>
                      <span>${formatNumber(premiumDetails.base)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Taxa do oráculo (0.5%)</span>
                      <span>${formatNumber(premiumDetails.oracle)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Taxa de rede (0.25%)</span>
                      <span>${formatNumber(premiumDetails.network)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-medium">
                      <span>Total do prêmio (USD)</span>
                      <span>${formatNumber(premiumDetails.total)}</span>
                    </div>
                    <div className="flex justify-between font-medium text-primary">
                      <span>Prêmio em {currentBalanceSymbol}</span>
                      <span>{formatNumber(premiumInCrypto)} {currentBalanceSymbol}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {insufficientCrypto && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                <p className="text-sm text-destructive">
                  Saldo insuficiente de {currentBalanceSymbol} para cobertura. 
                  Você tem: {formatNumber(currentBalance)} {currentBalanceSymbol} 
                  | Necessário: {formatNumber(cryptoEquivalent)} {currentBalanceSymbol}
                </p>
              </div>
            )}
            
            {insufficientForPremium && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                <p className="text-sm text-destructive">
                  Saldo insuficiente de {currentBalanceSymbol} para pagar o prêmio. 
                  Você tem: {formatNumber(currentBalance)} {currentBalanceSymbol}
                  | Necessário: {formatNumber(premiumInCrypto)} {currentBalanceSymbol}
                </p>
              </div>
            )}
            
            {/* Coverage Summary */}
            {coverageAmount && parseFloat(coverageAmount) > 0 && (
              <div className="space-y-2 text-xs text-muted-foreground">
                <Separator />
                <div className="flex justify-between">
                  <span>Cobertura máxima</span>
                  <span>${formatNumber(parseFloat(coverageAmount))}</span>
                </div>
                <div className="flex justify-between">
                  <span>Taxa de cobertura</span>
                  <span>{((premiumDetails.total / parseFloat(coverageAmount)) * 100).toFixed(2)}%</span>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Institutional Disclaimer */}
        <p className="text-xs text-muted-foreground italic px-1">
          ⚠️ Alfred fornece informações e simulações. A decisão final é sempre do usuário. Operações com criptoativos envolvem riscos, incluindo perda total do capital.
        </p>
        
        <DialogFooter className="flex-shrink-0 mt-4 pt-4 border-t">
          <Button onClick={onClose} variant="outline">
            Cancelar
          </Button>
          <Button 
            onClick={handlePurchase} 
            disabled={!canPurchase || loading}
            className="min-w-[140px]"
          >
            {loading && <Spinner className="mr-2 h-4 w-4" />}
            {loading ? "Adquirindo..." : "Adquirir Seguro"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}