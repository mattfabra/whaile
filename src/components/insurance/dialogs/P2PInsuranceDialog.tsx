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
import { Shield, AlertTriangle, Zap, Bug, Users, DollarSign } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useP2PInsurance } from "@/hooks/insurance/useP2PInsurance";
import { useInsurancePools } from "@/hooks/useInsurancePools";
import { RiskType } from "@/services/insurance/types";

interface P2PInsuranceDialogProps {
  open: boolean;
  onClose: () => void;
  initialData?: {
    contributionAmount?: number;
    riskType?: RiskType;
    lockPeriod?: number;
    token?: string;
  };
}

const riskTypeOptions: { value: RiskType; label: string; icon: React.ReactNode; description: string }[] = [
  {
    value: "smartContract",
    label: "Smart Contract",
    icon: <Bug className="h-4 w-4" />,
    description: "Proteção contra bugs e vulnerabilidades em smart contracts"
  },
  {
    value: "oracleFailure",
    label: "Oracle Failure",
    icon: <Zap className="h-4 w-4" />,
    description: "Proteção contra falhas de oráculos de preços"
  },
  {
    value: "privateKeyLoss",
    label: "Private Key Loss",
    icon: <Shield className="h-4 w-4" />,
    description: "Proteção contra perda de chaves privadas"
  },
  {
    value: "flightDelay",
    label: "Flight Delay",
    icon: <AlertTriangle className="h-4 w-4" />,
    description: "Proteção contra atrasos de voos"
  }
];

const lockPeriodOptions = [
  { value: 7, label: "7 dias" },
  { value: 30, label: "30 dias" },
  { value: 90, label: "90 dias" },
  { value: 180, label: "6 meses" },
  { value: 365, label: "1 ano" }
];

const tokenOptions = [
  { value: "USDT", label: "USDT" },
  { value: "USDC", label: "USDC" },
  { value: "DAI", label: "DAI" },
  { value: "BTC", label: "BTC" },
  { value: "ETH", label: "ETH" }
];

export function P2PInsuranceDialog({
  open,
  onClose,
  initialData
}: P2PInsuranceDialogProps) {
  const { pools, loading: poolsLoading } = useInsurancePools();
  const {
    contributionAmount,
    setContributionAmount,
    selectedToken,
    setSelectedToken,
    lockPeriod,
    setLockPeriod,
    selectedPool,
    setSelectedPool,
    yieldDetails,
    isAmountValid,
    handleJoinPool
  } = useP2PInsurance();

  const [localRiskType, setLocalRiskType] = useState<RiskType>(initialData?.riskType || "smartContract");
  const [isLoading, setIsLoading] = useState(false);

  // Initialize form with provided data
  React.useEffect(() => {
    if (initialData && open) {
      if (initialData.contributionAmount) {
        setContributionAmount(initialData.contributionAmount.toString());
      }
      if (initialData.token) {
        setSelectedToken(initialData.token);
      }
      if (initialData.lockPeriod) {
        setLockPeriod(initialData.lockPeriod);
      }
      if (initialData.riskType) {
        setLocalRiskType(initialData.riskType);
        // Find matching pool based on risk type
        const matchingPool = pools.find(pool => 
          pool.name.toLowerCase().includes(getRiskTypeKeyword(initialData.riskType!))
        );
        if (matchingPool) {
          setSelectedPool(matchingPool.id);
        }
      }
    }
  }, [initialData, open, pools, setContributionAmount, setSelectedToken, setLockPeriod, setSelectedPool]);

  const getRiskTypeKeyword = (riskType: RiskType): string => {
    const keywords = {
      smartContract: 'defi',
      oracleFailure: 'oracle',
      privateKeyLoss: 'key',
      flightDelay: 'flight'
    };
    return keywords[riskType] || 'defi';
  };

  const handleContribute = async () => {
    if (!isAmountValid() || !selectedPool) return;
    
    setIsLoading(true);
    try {
      await handleJoinPool();
      onClose();
    } catch (error) {
      console.error('Error contributing to P2P pool:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(2) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(2) + 'K';
    } else if (num < 0.01) {
      return num.toFixed(6);
    } else {
      return num.toFixed(2);
    }
  };

  const selectedRiskType = riskTypeOptions.find(opt => opt.value === localRiskType);
  const selectedLockPeriod = lockPeriodOptions.find(opt => opt.value === lockPeriod);
  const currentPool = pools.find(pool => pool.id === selectedPool);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center space-x-2">
            <Users className="h-5 w-5" />
            <span>Seguro P2P</span>
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="flex-1 -mx-6 px-6">
          <div className="space-y-4 py-2">
            {/* Pool Selection */}
            <div className="space-y-2">
              <Label>Pool de seguro</Label>
              <Select value={selectedPool || ""} onValueChange={setSelectedPool} disabled={poolsLoading}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um pool" />
                </SelectTrigger>
                <SelectContent>
                  {pools.map((pool) => (
                    <SelectItem key={pool.id} value={pool.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{pool.name}</span>
                        <Badge variant="secondary" className="ml-2">
                          {pool.averageAPY.toFixed(1)}% APY
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {currentPool && (
                <div className="rounded-lg bg-muted/50 p-3 text-sm">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">TVL:</span>
                      <span>${formatNumber(currentPool.totalValue)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Contribuidores:</span>
                      <span>{currentPool.activeContributors}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Score de Risco:</span>
                      <span>{currentPool.riskScore}/10</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Cobertura:</span>
                      <span>{currentPool.coverageRatio}%</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            <Separator />
            
            {/* Contribution Amount */}
            <div className="space-y-2">
              <Label htmlFor="contribution-amount">Valor da contribuição</Label>
              <div className="relative">
                <Input
                  id="contribution-amount"
                  type="text"
                  placeholder="0.00"
                  value={contributionAmount}
                  onChange={(e) => setContributionAmount(e.target.value)}
                />
                <DollarSign className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              </div>
            </div>
            
            {/* Token Selection */}
            <div className="space-y-2">
              <Label>Token de contribuição</Label>
              <Select value={selectedToken} onValueChange={setSelectedToken}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o token" />
                </SelectTrigger>
                <SelectContent>
                  {tokenOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Lock Period */}
            <div className="space-y-2">
              <Label>Período de lock</Label>
              <Select value={lockPeriod.toString()} onValueChange={(value) => setLockPeriod(parseInt(value))}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o período" />
                </SelectTrigger>
                <SelectContent>
                  {lockPeriodOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value.toString()}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Risk Type Selection */}
            <div className="space-y-2">
              <Label>Tipo de risco coberto</Label>
              <Select value={localRiskType} onValueChange={(value: RiskType) => setLocalRiskType(value)}>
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
            
            {/* Yield Details */}
            {contributionAmount && parseFloat(contributionAmount) > 0 && currentPool && (
              <div className="rounded-lg bg-primary/5 border border-primary/20 p-3">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Detalhes do rendimento</span>
                    <Badge variant="secondary">
                      {selectedLockPeriod?.label}
                    </Badge>
                  </div>
                  
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">APY projetado</span>
                      <span>{yieldDetails.apy.toFixed(2)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Rendimento anual</span>
                      <span>${formatNumber(yieldDetails.annual)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Taxa de protocolo</span>
                      <span>${formatNumber(yieldDetails.fee)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-medium">
                      <span>Rendimento líquido/ano</span>
                      <span>${formatNumber(yieldDetails.final)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* Validation Messages */}
            {contributionAmount && !isAmountValid() && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                <p className="text-sm text-destructive">
                  Valor mínimo de contribuição não atingido para {selectedToken}.
                </p>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Institutional Disclaimer */}
        <p className="text-xs text-muted-foreground italic px-1">
          ⚠️ Alfred fornece informações e simulações. A decisão final é sempre do usuário. Operações com criptoativos envolvem riscos, incluindo perda total do capital.
        </p>
        
        <DialogFooter className="flex-shrink-0">
          <Button onClick={onClose} variant="outline">
            Cancelar
          </Button>
          <Button 
            onClick={handleContribute} 
            disabled={!isAmountValid() || !selectedPool || isLoading}
            className="min-w-[140px]"
          >
            {isLoading && <Spinner className="mr-2 h-4 w-4" />}
            {isLoading ? "Contribuindo..." : "Contribuir"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}