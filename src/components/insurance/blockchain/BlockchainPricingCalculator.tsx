import React from "react";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Shield } from "lucide-react";

interface PremiumDetails {
  base: number;
  oracle: number;
  network: number;
  total: number;
  totalUSD: number;
}

interface BlockchainPricingCalculatorProps {
  premiumDetails: PremiumDetails;
  isLoading: boolean;
  handlePurchase: () => void;
  coverageAmount: string;
  currentBalance: number;
  formatNumber: (num: number) => string;
  duration: number;
  canPurchase: boolean;
  paymentAsset?: string;
  selectedAssetBalance?: number;
}

export const BlockchainPricingCalculator: React.FC<BlockchainPricingCalculatorProps> = ({
  premiumDetails,
  isLoading,
  handlePurchase,
  coverageAmount,
  currentBalance,
  formatNumber,
  duration,
  canPurchase,
  paymentAsset = "USDT",
  selectedAssetBalance = 0
}) => {
  const insufficientBalance = premiumDetails.total > currentBalance;
  const durationInDays = Math.round(duration / (24 * 60 * 60));
  
  return (
    <div className="space-y-6 pb-8">
      {/* Premium Breakdown */}
      {coverageAmount && parseFloat(coverageAmount) > 0 && (
        <div className="rounded-lg bg-primary/5 border border-primary/20 p-4">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Detalhes do prêmio</span>
              <Badge variant="secondary">
                {durationInDays} dias
              </Badge>
            </div>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Prêmio base (5%)</span>
                <div className="text-right">
                  <div>{formatNumber(premiumDetails.base)} {paymentAsset}</div>
                  <div className="text-xs text-muted-foreground">${formatNumber(premiumDetails.base * (premiumDetails.totalUSD / premiumDetails.total || 1))}</div>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Taxa do oráculo (0.5%)</span>
                <div className="text-right">
                  <div>{formatNumber(premiumDetails.oracle)} {paymentAsset}</div>
                  <div className="text-xs text-muted-foreground">${formatNumber(premiumDetails.oracle * (premiumDetails.totalUSD / premiumDetails.total || 1))}</div>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Taxa de rede (0.25%)</span>
                <div className="text-right">
                  <div>{formatNumber(premiumDetails.network)} {paymentAsset}</div>
                  <div className="text-xs text-muted-foreground">${formatNumber(premiumDetails.network * (premiumDetails.totalUSD / premiumDetails.total || 1))}</div>
                </div>
              </div>
              <Separator />
              <div className="flex justify-between font-medium text-base">
                <span>Total do prêmio</span>
                <div className="text-right">
                  <div>{formatNumber(premiumDetails.total)} {paymentAsset}</div>
                  <div className="text-sm text-muted-foreground">${formatNumber(premiumDetails.totalUSD)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {insufficientBalance && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
          <p className="text-sm text-destructive">
            Saldo disponível insuficiente de {paymentAsset} para pagar o prêmio. 
            Você tem: {formatNumber(currentBalance)} {paymentAsset} disponível
            | Necessário: {formatNumber(premiumDetails.total)} {paymentAsset} (${formatNumber(premiumDetails.totalUSD)})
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

      <Button 
        className="w-full min-h-[44px]" 
        onClick={handlePurchase}
        disabled={!canPurchase || isLoading}
      >
        {isLoading && <Spinner className="mr-2 h-4 w-4" />}
        <Shield className="mr-2 h-4 w-4" />
        {isLoading ? "Adquirindo..." : "Adquirir Seguro"}
      </Button>
    </div>
  );
};