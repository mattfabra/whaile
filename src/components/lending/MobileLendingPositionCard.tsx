
import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LendingPosition, BorrowingPosition } from "@/types/wallet";
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ArrowDownCircle } from 'lucide-react';
import { formatStakingNumber } from "@/services/crypto/stakingYieldService";

interface LendingPositionCardProps {
  position: LendingPosition;
  onWithdraw: (id: string) => void;
}

interface BorrowingPositionCardProps {
  position: BorrowingPosition;
  onRepay: (id: string) => void;
}

export const MobileLendingPositionCard: React.FC<LendingPositionCardProps> = ({ position, onWithdraw }) => {
  const startDate = new Date(position.startDate);
  
  return (
    <Card className="mobile-card overflow-hidden mb-3 border-l-4 border-l-green-500 animate-fade-in">
      <CardContent className="p-3">
        <div className="flex justify-between items-center mb-2">
          <div className="flex items-center gap-2">
            <div className="bg-primary/20 rounded-full p-1.5">
              <ArrowDownCircle className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h4 className="font-medium">{position.asset}</h4>
              <p className="text-xs text-muted-foreground">Emprestado</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-medium">{position.amount.toFixed(4)}</p>
            <div className="text-xs text-green-500">APY: {position.apy.toFixed(2)}%</div>
          </div>
        </div>
        
        <div className="flex justify-between text-xs text-muted-foreground mb-3">
          <div className="info-tooltip">
            <span>Desde {formatDistanceToNow(startDate, { addSuffix: true, locale: ptBR })}</span>
            <div className="tooltip-text">
              Data de início: {startDate.toLocaleDateString()}
            </div>
          </div>
          <div className="info-tooltip">
            <span>Rendimentos: +{position.interest.toFixed(4)}</span>
            <div className="tooltip-text">
              Juros acumulados desde o início da posição
            </div>
          </div>
        </div>
        
        <Button 
          onClick={() => onWithdraw(position.id)} 
          variant="outline" 
          size="sm" 
          className="w-full text-xs"
        >
          Encerrar Posição
        </Button>
      </CardContent>
    </Card>
  );
};

export const MobileBorrowingPositionCard: React.FC<BorrowingPositionCardProps> = ({ position, onRepay }) => {
  const startDate = new Date(position.startDate);
  
  return (
    <Card className="mobile-card overflow-hidden mb-3 border-l-4 border-l-amber-500 animate-fade-in">
      <CardContent className="p-3">
        <div className="flex justify-between items-center mb-2">
          <div className="flex items-center gap-2">
            <div className="bg-orange-500/20 rounded-full p-1.5">
              <ArrowDownCircle className="h-4 w-4 text-orange-500" />
            </div>
            <div>
              <h4 className="font-medium">{position.asset}</h4>
              <p className="text-xs text-muted-foreground">Tomado</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-medium">{position.amount.toFixed(4)}</p>
            <div className="text-xs text-orange-500">APR: {position.apr.toFixed(2)}%</div>
          </div>
        </div>
        
        <div className="bg-muted/30 p-2 rounded-lg mb-3">
          <div className="flex justify-between mb-1">
            <span className="text-xs">Colateral:</span>
            <span className="text-xs font-medium">{position.collateral.asset}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-xs">Valor:</span>
            <span className="text-xs font-medium">${position.collateral.value.toFixed(2)}</span>
          </div>
        </div>
        
        <div className="flex justify-between text-xs text-muted-foreground mb-3">
          <div className="info-tooltip">
            <span>Desde {formatDistanceToNow(startDate, { addSuffix: true, locale: ptBR })}</span>
            <div className="tooltip-text">
              Data de início: {startDate.toLocaleDateString()}
            </div>
          </div>
          <div className="info-tooltip">
            <span>Juros: -{position.interest.toFixed(4)}</span>
            <div className="tooltip-text">
              Juros acumulados desde o início do empréstimo
            </div>
          </div>
        </div>
        
        <Button 
          onClick={() => onRepay(position.id)} 
          variant="outline" 
          size="sm" 
          className="w-full text-xs"
        >
          Pagar Empréstimo
        </Button>
      </CardContent>
    </Card>
  );
};
