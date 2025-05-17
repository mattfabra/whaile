
import React from "react";
import { Separator } from "@/components/ui/separator";
import { Coins, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PremiumDetails {
  base: number;
  oracle: number;
  network: number;
  total: number;
}

interface BlockchainPricingCalculatorProps {
  premiumDetails: PremiumDetails;
  isLoading: boolean;
  handlePurchase: () => void;
  coverageAmount: string;
}

export const BlockchainPricingCalculator: React.FC<BlockchainPricingCalculatorProps> = ({
  premiumDetails,
  isLoading,
  handlePurchase,
  coverageAmount,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-muted/30 p-4 rounded-lg space-y-3">
        <h3 className="font-medium flex items-center gap-2">
          <Coins className="h-4 w-4" />
          Prêmio Calculado
        </h3>
        
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Base Premium (5%)</span>
            <span>${premiumDetails.base.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Taxa de Oracle (0.5%)</span>
            <span>${premiumDetails.oracle.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Taxa de Rede (0.25%)</span>
            <span>${premiumDetails.network.toFixed(2)}</span>
          </div>
          <Separator />
          <div className="flex justify-between font-medium">
            <span>Total a pagar</span>
            <span>${premiumDetails.total.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <Button 
        className="w-full" 
        onClick={handlePurchase}
        disabled={isLoading || !coverageAmount || parseFloat(coverageAmount) <= 0}
      >
        {isLoading ? (
          <>Processando...</>
        ) : (
          <>
            <Zap className="mr-2 h-4 w-4" />
            Purchase Insurance & Mint Policy NFT
          </>
        )}
      </Button>
    </div>
  );
};
