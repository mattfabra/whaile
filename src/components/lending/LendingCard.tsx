
import { useState } from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Coins, ArrowRight, DollarSign, TrendingUp, ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { getLendingBorrowingSummary } from "@/services/crypto/lendingService";
import { LendingDashboard } from "./LendingDashboard";
import { useIsMobile } from "@/hooks/use-mobile";

export function LendingCard() {
  const { lendingPositions, borrowingPositions } = useWallet();
  const { prices } = useCryptoPrices();
  const isMobile = useIsMobile();
  
  // Obter o resumo das atividades de empréstimo
  const summary = getLendingBorrowingSummary(lendingPositions, borrowingPositions, prices);
  
  return (
    <div className="space-y-4">
      <Card className="border-primary/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg md:text-xl flex items-center">
            <Coins className="mr-2 h-5 w-5 text-primary" />
            Empréstimos e Financiamentos
          </CardTitle>
        </CardHeader>
        
        <CardContent className="pb-2">
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div className="space-y-1 bg-muted/30 p-3 rounded-lg">
              <p className="text-xs md:text-sm text-muted-foreground">Total Fornecido</p>
              <p className="text-lg md:text-2xl font-semibold">
                ${summary.totalSupplied.toFixed(2)}
              </p>
            </div>
            <div className="space-y-1 bg-muted/30 p-3 rounded-lg">
              <p className="text-xs md:text-sm text-muted-foreground">Total Emprestado</p>
              <p className="text-lg md:text-2xl font-semibold">
                ${summary.totalBorrowed.toFixed(2)}
              </p>
            </div>
          </div>
          
          <div className="space-y-3 text-sm md:text-base">
            <div className="flex justify-between items-center border-t pt-3">
              <div className="flex items-center">
                <TrendingUp className="h-4 w-4 mr-2 text-green-500" />
                <span>APY Médio Ganho</span>
              </div>
              <div className="font-medium text-green-500">
                {summary.netApy.toFixed(2)}%
              </div>
            </div>
            
            <div className="flex justify-between items-center">
              <div className="flex items-center">
                <ArrowUp className="h-4 w-4 mr-2 text-primary" />
                <span>Posições de Empréstimo</span>
              </div>
              <div className="font-medium">
                {lendingPositions.length}
              </div>
            </div>
            
            <div className="flex justify-between items-center">
              <div className="flex items-center">
                <ArrowDown className="h-4 w-4 mr-2 text-orange-500" />
                <span>Posições de Tomada</span>
              </div>
              <div className="font-medium">
                {borrowingPositions.length}
              </div>
            </div>
          </div>
        </CardContent>
        
        <CardFooter className="px-2 pt-0">
          <LendingDashboard />
        </CardFooter>
      </Card>
    </div>
  );
}

export default LendingCard;
