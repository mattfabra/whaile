import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Loader2, Landmark, Shield } from "lucide-react";

interface RwaPositionCardProps {
  title: string;
  investedUsdc: number;
  currentBalance: number;
  balanceLabel?: string;
  apyPercent: number;
  depositDate: string | null;
  brlRate: number | null;
  isWithdrawing?: boolean;
  badge?: string;
  onInvestMore: () => void;
  onWithdraw: () => void;
}

const fmtBrl = (n: number) =>
  `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtNum = (n: number, dec = 2) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: Math.min(2, dec), maximumFractionDigits: dec });

const fmtDate = (iso: string | null) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('pt-BR');
};

export const RwaPositionCard = ({
  title,
  investedUsdc,
  currentBalance,
  balanceLabel = 'USDC equivalente',
  apyPercent,
  depositDate,
  brlRate,
  isWithdrawing = false,
  badge,
  onInvestMore,
  onWithdraw,
}: RwaPositionCardProps) => {
  const earnings = Math.max(0, currentBalance - investedUsdc);
  const projectedYear = investedUsdc * (apyPercent / 100);
  const progressPercent = projectedYear > 0 ? Math.min(100, (earnings / projectedYear) * 100) : 0;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Landmark className="h-4 w-4 text-primary" />
          <h4 className="font-semibold text-sm">{title}</h4>
          {badge && (
            <span className="text-[10px] font-bold bg-accent/20 text-accent px-2 py-0.5 rounded-full flex items-center gap-1">
              <Shield className="h-3 w-3" />
              {badge}
            </span>
          )}
        </div>
        <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
          ~{fmtNum(apyPercent, 1)}% a.a.
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <span className="text-muted-foreground text-xs">Investido</span>
          <div className="font-semibold">{fmtNum(investedUsdc)} USDC</div>
          {brlRate != null && (
            <span className="text-xs text-muted-foreground">~{fmtBrl(investedUsdc * brlRate)}</span>
          )}
        </div>
        <div>
          <span className="text-muted-foreground text-xs">Saldo atual</span>
          <div className="font-semibold">{fmtNum(currentBalance, 4)} {balanceLabel}</div>
        </div>
        <div>
          <span className="text-muted-foreground text-xs">Rendimento acumulado</span>
          <div className="font-semibold text-accent">+{fmtNum(earnings, 4)} USDC</div>
          {brlRate != null && earnings > 0 && (
            <span className="text-xs text-accent">+{fmtBrl(earnings * brlRate)}</span>
          )}
        </div>
        <div>
          <span className="text-muted-foreground text-xs">Investido em</span>
          <div className="font-semibold">{fmtDate(depositDate)}</div>
        </div>
      </div>

      {/* Projection + progress */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Projeção em 1 ano: +{fmtNum(projectedYear)} USDC</span>
          <span className="text-muted-foreground">{fmtNum(progressPercent, 0)}%</span>
        </div>
        <Progress value={progressPercent} className="h-1.5" />
      </div>

      <div className="flex gap-2 pt-1">
        <Button size="sm" variant="outline" className="flex-1" onClick={onInvestMore}>
          Investir mais
        </Button>
        <Button
          size="sm"
          variant="destructive"
          className="flex-1"
          disabled={isWithdrawing || currentBalance <= 0}
          onClick={onWithdraw}
        >
          {isWithdrawing ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
          Resgatar
        </Button>
      </div>
    </Card>
  );
};

// Special combined card for Protected Investment
interface ProtectedPositionCardProps {
  protectedInvested: number;
  protectedBalance: number;
  yieldInvested: number;
  yieldBalance: number;
  depositDate: string | null;
  brlRate: number | null;
  isWithdrawing?: boolean;
  onInvestMore: () => void;
  onWithdraw: () => void;
}

export const ProtectedPositionCard = ({
  protectedInvested,
  protectedBalance,
  yieldInvested,
  yieldBalance,
  depositDate,
  brlRate,
  isWithdrawing = false,
  onInvestMore,
  onWithdraw,
}: ProtectedPositionCardProps) => {
  const totalInvested = protectedInvested + yieldInvested;
  const totalCurrent = protectedBalance + yieldBalance;
  const totalEarnings = Math.max(0, totalCurrent - totalInvested);
  const protectedEarnings = Math.max(0, protectedBalance - protectedInvested);
  const yieldEarnings = Math.max(0, yieldBalance - yieldInvested);

  return (
    <Card className="p-4 space-y-3 border-accent/30">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-accent" />
          <h4 className="font-semibold text-sm">Investimento Protegido</h4>
          <span className="text-[10px] font-bold bg-accent/20 text-accent px-2 py-0.5 rounded-full">
            Exclusivo Whaile
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <span className="text-muted-foreground text-xs">Parte protegida</span>
          <div className="font-semibold">{fmtNum(protectedInvested)} USDC</div>
          {protectedEarnings > 0 && (
            <span className="text-xs text-accent">+{fmtNum(protectedEarnings)} USDC</span>
          )}
        </div>
        <div>
          <span className="text-muted-foreground text-xs">Parte rentabilizada</span>
          <div className="font-semibold">{fmtNum(yieldInvested)} USDC</div>
          {yieldEarnings > 0 && (
            <span className="text-xs text-accent">+{fmtNum(yieldEarnings)} USDC</span>
          )}
        </div>
        <div>
          <span className="text-muted-foreground text-xs">Rendimento total acumulado</span>
          <div className="font-semibold text-accent">+{fmtNum(totalEarnings)} USDC</div>
          {brlRate != null && totalEarnings > 0 && (
            <span className="text-xs text-accent">+{fmtBrl(totalEarnings * brlRate)}</span>
          )}
        </div>
        <div>
          <span className="text-muted-foreground text-xs">Investido em</span>
          <div className="font-semibold">{fmtDate(depositDate)}</div>
        </div>
      </div>

      <div className="flex gap-2 pt-1">
        <Button size="sm" variant="outline" className="flex-1" onClick={onInvestMore}>
          Investir mais
        </Button>
        <Button
          size="sm"
          variant="destructive"
          className="flex-1"
          disabled={isWithdrawing || totalCurrent <= 0}
          onClick={onWithdraw}
        >
          {isWithdrawing ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
          Resgatar tudo
        </Button>
      </div>
    </Card>
  );
};
