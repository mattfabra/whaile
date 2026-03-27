import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Loader2, Sprout } from "lucide-react";
import { PoolKey } from "@/services/solana/meteoraFarming";
import { PoolEarnings } from "@/hooks/useMeteoraFarming";

interface FarmingPositionCardProps {
  poolKey: PoolKey;
  tokenASymbol: string;
  tokenBSymbol: string;
  depositedA: number;
  depositedB: number;
  earnings: PoolEarnings | null;
  depositDate: string | null;
  lastCompoundAt: string | null;
  autoCompound: boolean;
  solPrice: number;
  brlRate: number | null;
  estimatedApy: number;
  isWithdrawing: boolean;
  isTogglingCompound?: boolean;
  onWithdraw: () => void;
  onToggleAutoCompound: (enabled: boolean) => void;
  onNavigateFarming: () => void;
}

const fmtBrl = (n: number) =>
  `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtNum = (n: number, decimals = 4) => {
  const safeDecimals = Math.max(0, decimals);
  return n.toLocaleString('pt-BR', {
    minimumFractionDigits: Math.min(2, safeDecimals),
    maximumFractionDigits: safeDecimals,
  });
};

const fmtDate = (iso: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR');
};

const fmtDateTime = (iso: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
};

/**
 * Estimate the USD value of a token amount.
 * SOL uses solPrice; stablecoins use 1:1.
 */
function tokenUsdValue(symbol: string, amount: number, solPrice: number): number {
  if (symbol === 'SOL') return amount * solPrice;
  return amount; // USDC, USDT ≈ 1 USD
}

export const FarmingPositionCard = ({
  poolKey,
  tokenASymbol,
  tokenBSymbol,
  depositedA,
  depositedB,
  earnings,
  depositDate,
  lastCompoundAt,
  autoCompound,
  solPrice,
  brlRate,
  estimatedApy,
  isWithdrawing,
  onWithdraw,
  onToggleAutoCompound,
  onNavigateFarming,
}: FarmingPositionCardProps) => {
  const earningsA = earnings?.tokenA ?? 0;
  const earningsB = earnings?.tokenB ?? 0;

  const depositedUsd = tokenUsdValue(tokenASymbol, depositedA, solPrice) + tokenUsdValue(tokenBSymbol, depositedB, solPrice);
  const earningsUsd = tokenUsdValue(tokenASymbol, earningsA, solPrice) + tokenUsdValue(tokenBSymbol, earningsB, solPrice);

  // Use the token that is NOT SOL as the "earnings display" unit, or default to tokenB
  const earningsDisplaySymbol = tokenBSymbol === 'SOL' ? tokenASymbol : tokenBSymbol;
  const earningsDisplayAmount = earningsDisplaySymbol === tokenASymbol ? earningsA : earningsB;

  const projectedYearUsd = depositedUsd * (estimatedApy / 100);

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sprout className="h-4 w-4 text-primary" />
          <h4 className="font-semibold text-sm">Grupo {poolKey}</h4>
        </div>
        <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
          ~{fmtNum(estimatedApy, 1)}% a.a.
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <span className="text-muted-foreground text-xs">Depositado</span>
          <div className="font-semibold">
            {fmtNum(depositedA)} {tokenASymbol} + {fmtNum(depositedB)} {tokenBSymbol}
          </div>
          {brlRate != null && (
            <span className="text-xs text-muted-foreground">~{fmtBrl(depositedUsd * brlRate)}</span>
          )}
        </div>

        <div>
          <span className="text-muted-foreground text-xs">Rendimento acumulado</span>
          <div className="font-semibold text-accent">
            +{fmtNum(earningsDisplayAmount)} {earningsDisplaySymbol}
          </div>
          {brlRate != null && earningsUsd > 0 && (
            <span className="text-xs text-accent">+{fmtBrl(earningsUsd * brlRate)}</span>
          )}
        </div>

        <div>
          <span className="text-muted-foreground text-xs">Investido em</span>
          <div className="font-semibold">{fmtDate(depositDate)}</div>
        </div>

        <div>
          <span className="text-muted-foreground text-xs">Último reinvestimento</span>
          <div className="font-semibold">{fmtDateTime(lastCompoundAt)}</div>
        </div>

        <div className="col-span-2">
          <span className="text-muted-foreground text-xs">Projeção em 1 ano</span>
          <div className="font-semibold">
            +{fmtNum(projectedYearUsd, 2)} USD estimado
            {brlRate != null && (
              <span className="text-muted-foreground text-xs ml-1">(~{fmtBrl(projectedYearUsd * brlRate)})</span>
            )}
          </div>
        </div>
      </div>

      {/* Auto-compound toggle */}
      <div className="flex items-center justify-between py-1 border-t border-border">
        <span className="text-sm">Reinvestimento Automático</span>
        <Switch
          checked={autoCompound}
          onCheckedChange={onToggleAutoCompound}
        />
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        <Button
          size="sm"
          variant="destructive"
          className="flex-1"
          disabled={isWithdrawing}
          onClick={onWithdraw}
        >
          {isWithdrawing ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
          Resgatar tudo
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="flex-1"
          onClick={onNavigateFarming}
        >
          Depositar mais
        </Button>
      </div>
    </Card>
  );
};
