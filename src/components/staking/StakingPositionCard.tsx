import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Lock, Unlock, Gift, AlertTriangle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface StakingPositionCardProps {
  position: {
    id: number;
    amount: string;
    stakedAt: number;
    unlockAt: number;
    pendingRewards: string;
    multiplier: number;
    apy: number;
    lockPeriodDays: number;
  };
  onUnstake: (id: number) => void;
  onClaim: (id: number) => void;
  onEmergencyWithdraw: (id: number) => void;
  isLoading: boolean;
}

export const StakingPositionCard = ({
  position,
  onUnstake,
  onClaim,
  onEmergencyWithdraw,
  isLoading
}: StakingPositionCardProps) => {
  const isLocked = Date.now() / 1000 < position.unlockAt;
  const unlockDate = new Date(position.unlockAt * 1000);
  const stakedDate = new Date(position.stakedAt * 1000);
  const hasRewards = parseFloat(position.pendingRewards) > 0;

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="text-2xl font-bold text-foreground">
            {parseFloat(position.amount).toFixed(4)} WHAI
          </div>
          <div className="text-sm text-muted-foreground">
            Stake desde {formatDistanceToNow(stakedDate, { addSuffix: true, locale: ptBR })}
          </div>
        </div>
        
        <Badge variant={isLocked ? 'default' : 'secondary'}>
          {isLocked ? (
            <>
              <Lock className="h-3 w-3 mr-1" />
              Bloqueado
            </>
          ) : (
            <>
              <Unlock className="h-3 w-3 mr-1" />
              Desbloqueado
            </>
          )}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-4 py-4 border-y border-border">
        <div>
          <div className="text-sm text-muted-foreground">Rewards Pendentes</div>
          <div className="text-xl font-semibold text-accent">
            {parseFloat(position.pendingRewards).toFixed(6)} WHAI
          </div>
        </div>
        
        <div>
          <div className="text-sm text-muted-foreground">APY</div>
          <div className="text-xl font-semibold text-primary">
            {position.apy}%
          </div>
        </div>

        <div>
          <div className="text-sm text-muted-foreground">Multiplicador</div>
          <div className="text-xl font-semibold text-foreground">
            {position.multiplier.toFixed(2)}x
          </div>
        </div>

        <div>
          <div className="text-sm text-muted-foreground">
            {isLocked ? 'Desbloqueia em' : 'Desbloqueado há'}
          </div>
          <div className="text-sm font-medium text-foreground">
            {formatDistanceToNow(unlockDate, { addSuffix: !isLocked, locale: ptBR })}
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        {hasRewards && (
          <Button
            variant="outline"
            onClick={() => onClaim(position.id)}
            disabled={isLoading}
            className="flex-1"
          >
            <Gift className="h-4 w-4 mr-2" />
            Coletar Rewards
          </Button>
        )}
        
        {!isLocked ? (
          <Button
            onClick={() => onUnstake(position.id)}
            disabled={isLoading}
            className="flex-1"
          >
            Retirar Tudo
          </Button>
        ) : (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="flex-1">
                <AlertTriangle className="h-4 w-4 mr-2" />
                Retirada Emergencial
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Retirada de Emergência</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta ação retirará seus tokens antes do período de lock terminar.
                  <strong className="block mt-2 text-destructive">
                    Você perderá 10% do valor como penalidade e NÃO receberá rewards.
                  </strong>
                  Tem certeza que deseja continuar?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onEmergencyWithdraw(position.id)}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Confirmar Retirada
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </Card>
  );
};
