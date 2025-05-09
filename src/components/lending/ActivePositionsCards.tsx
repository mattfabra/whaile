
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";
import { LendingPosition, BorrowingPosition } from "@/types/wallet";
import { ArrowUp, ArrowDown } from "lucide-react";

interface ActiveLendingPositionsProps {
  positions: LendingPosition[];
  onWithdraw: (id: string) => void;
}

interface ActiveBorrowingPositionsProps {
  positions: BorrowingPosition[];
  onRepay: (id: string) => void;
}

export function ActiveLendingPositions({ positions, onWithdraw }: ActiveLendingPositionsProps) {
  if (positions.length === 0) return null;
  
  return (
    <div className="mt-4 animate-fade-in">
      <h3 className="text-sm font-medium mb-2">Suas posições ativas</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {positions.map((position) => (
          <Card key={position.id} id={`position-${position.id}`} className="p-3 bg-muted/20 hover:shadow-md transition-shadow border-l-4 border-l-green-500">
            <div className="flex justify-between items-center mb-3">
              <div className="font-medium">{position.asset}</div>
              <div className="text-xs bg-green-500/10 text-green-500 px-2 py-1 rounded-full">
                Fornecendo
              </div>
            </div>
            
            <div className="space-y-2 mb-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Valor</span>
                <span className="font-medium">{formatStakingNumber(position.amount)}</span>
              </div>
              
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Rendimento</span>
                <span className="font-medium text-green-500">
                  +{formatStakingNumber(position.interest)}
                </span>
              </div>
              
              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center">
                  <ArrowUp className="h-3 w-3 text-green-500 mr-1" />
                  <span className="text-muted-foreground">APY</span>
                </div>
                <span className="font-medium text-green-500">{formatStakingNumber(position.apy)}%</span>
              </div>
            </div>
            
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => onWithdraw(position.id)}
            >
              Encerrar Posição
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ActiveBorrowingPositions({ positions, onRepay }: ActiveBorrowingPositionsProps) {
  if (positions.length === 0) return null;
  
  return (
    <div className="mt-4 animate-fade-in">
      <h3 className="text-sm font-medium mb-2">Seus empréstimos ativos</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {positions.map((position) => (
          <Card key={position.id} id={`position-${position.id}`} className="p-3 bg-muted/20 hover:shadow-md transition-shadow border-l-4 border-l-amber-500">
            <div className="flex justify-between items-center mb-3">
              <div className="font-medium">{position.asset}</div>
              <div className="text-xs bg-amber-500/10 text-amber-500 px-2 py-1 rounded-full">
                Tomando
              </div>
            </div>
            
            <div className="space-y-2 mb-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Valor</span>
                <span className="font-medium">{formatStakingNumber(position.amount)}</span>
              </div>
              
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Juros</span>
                <span className="font-medium text-amber-500">
                  +{formatStakingNumber(position.interest)}
                </span>
              </div>
              
              <div className="flex justify-between items-center text-sm">
                <div className="flex items-center">
                  <ArrowDown className="h-3 w-3 text-amber-500 mr-1" />
                  <span className="text-muted-foreground">APR</span>
                </div>
                <span className="font-medium text-amber-500">{formatStakingNumber(position.apr)}%</span>
              </div>
              
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Colateral</span>
                <span className="font-medium">
                  {formatStakingNumber(position.collateral.amount)} {position.collateral.asset}
                </span>
              </div>
            </div>
            
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => onRepay(position.id)}
            >
              Pagar Empréstimo
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
