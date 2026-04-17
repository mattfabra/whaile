import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Coins, Calendar, TrendingUp, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface StakingPositionCardProps {
  type: 'classic' | 'premium';
  depositedSol: number;
  currentSolEquivalent: number;
  tokenBalance?: number;
  depositDate: string | null;
  solPrice: number;
  brlRate: number | null;
  apyPercent: number;
  isWithdrawing: boolean;
  onWithdraw: (amount: number) => Promise<void>;
  onNavigateStaking: () => void;
}

const fmt = (n: number, decimals = 4) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: decimals });

const fmtBrl = (n: number) =>
  `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const StakingPositionCard = ({
  type,
  depositedSol,
  currentSolEquivalent,
  tokenBalance = 0,
  depositDate,
  solPrice,
  brlRate,
  apyPercent,
  isWithdrawing,
  onWithdraw,
  onNavigateStaking,
}: StakingPositionCardProps) => {
  const { toast } = useToast();
  const [withdrawing, setWithdrawing] = useState(false);

  const title = type === 'classic' ? 'Rendimento Clássico' : 'Rendimento Premium';
  const earnings = currentSolEquivalent - depositedSol;
  const earningsUsd = earnings * solPrice;
  const earningsBrl = brlRate ? earningsUsd * brlRate : null;
  const projection1y = currentSolEquivalent * (apyPercent / 100);

  const formattedDate = depositDate
    ? new Date(depositDate).toLocaleDateString('pt-BR')
    : '—';

  // Enable withdraw whenever there is on-chain token balance OR a SOL equivalent
  const canWithdraw = tokenBalance > 0 || currentSolEquivalent > 0;

  const handleWithdraw = async () => {
    if (!canWithdraw) return;
    setWithdrawing(true);
    try {
      await onWithdraw(currentSolEquivalent);
      toast({ title: 'Resgate realizado!', description: `${fmt(currentSolEquivalent)} SOL resgatados com sucesso.` });
    } catch {
      toast({ variant: 'destructive', title: 'Erro ao resgatar', description: 'Tente novamente.' });
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <Card className="p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`p-2 rounded-lg ${type === 'premium' ? 'bg-yellow-500/10' : 'bg-primary/10'}`}>
            <Coins className={`h-4 w-4 ${type === 'premium' ? 'text-yellow-500' : 'text-primary'}`} />
          </div>
          <h4 className="font-semibold text-sm">{title}</h4>
        </div>
        <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
          ~{apyPercent}% a.a.
        </span>
      </div>

      {/* Details */}
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <span className="text-muted-foreground text-xs">Depositado</span>
          <div className="font-semibold">{fmt(depositedSol)} SOL</div>
        </div>
        <div>
          <span className="text-muted-foreground text-xs">Saldo atual</span>
          <div className="font-semibold">{fmt(currentSolEquivalent)} SOL</div>
        </div>
        <div>
          <span className="text-muted-foreground text-xs">Rendimento acumulado</span>
          <div className={`font-semibold ${earnings >= 0 ? 'text-green-500' : 'text-destructive'}`}>
            {earnings >= 0 ? '+' : ''}{fmt(earnings)} SOL
          </div>
        </div>
        <div>
          <span className="text-muted-foreground text-xs">Rendimento em reais</span>
          <div className={`font-semibold ${earnings >= 0 ? 'text-green-500' : 'text-destructive'}`}>
            {earningsBrl !== null
              ? `${earnings >= 0 ? '+' : ''}${fmtBrl(earningsBrl)}`
              : '—'}
          </div>
        </div>
        <div>
          <span className="text-muted-foreground text-xs flex items-center gap-1">
            <Calendar className="h-3 w-3" /> Investido em
          </span>
          <div className="font-semibold">{formattedDate}</div>
        </div>
        <div>
          <span className="text-muted-foreground text-xs flex items-center gap-1">
            <TrendingUp className="h-3 w-3" /> Projeção em 1 ano
          </span>
          <div className="font-semibold text-primary">+{fmt(projection1y)} SOL</div>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2 pt-1">
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="flex-1"
            disabled={withdrawing || isWithdrawing || !canWithdraw}
            onClick={handleWithdraw}
          >
            {withdrawing ? 'Resgatando...' : 'Resgatar'}
          </Button>
          <Button
            size="sm"
            className="flex-1"
            onClick={onNavigateStaking}
          >
            Depositar mais <ArrowUpRight className="h-3 w-3 ml-1" />
          </Button>
        </div>
        {canWithdraw && (
          <p className="text-xs text-muted-foreground text-center">
            Resgate instantâneo — seu SOL volta em segundos
          </p>
        )}
      </div>
    </Card>
  );
};
