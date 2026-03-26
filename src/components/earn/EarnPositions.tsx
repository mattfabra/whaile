import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, TrendingUp, Coins, Sprout, Landmark } from "lucide-react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useSolanaStaking } from "@/hooks/useSolanaStaking";
import { useUSDYBalance } from "@/hooks/useUSDYBalance";
import { useKaminoLending } from "@/hooks/useKaminoLending";
import { useMarginfiLending } from "@/hooks/useMarginfiLending";
import { useMeteoraVault } from "@/hooks/useMeteoraVault";
import { useMapleLending } from "@/hooks/useMapleLending";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useMeteoraFarming } from "@/hooks/useMeteoraFarming";

interface PositionCardProps {
  name: string;
  balance: number;
  unit: string;
  apyPercent: number;
  brlRate: number | null;
  /** multiplier to convert balance unit to USD (e.g. SOL price) */
  usdMultiplier?: number;
}

const PositionCard = ({ name, balance, unit, apyPercent, brlRate, usdMultiplier = 1 }: PositionCardProps) => {
  const balanceUsd = balance * usdMultiplier;
  const dailyYield = balanceUsd * (apyPercent / 100) / 365;
  const accumulatedYield = balanceUsd * (apyPercent / 100) * (1 / 12); // ~1 month estimate

  return (
    <Card className="p-4 space-y-2">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-sm">{name}</h4>
        <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
          ~{apyPercent}% a.a.
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <span className="text-muted-foreground text-xs">Investido</span>
          <div className="font-semibold">
            {balance.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} {unit}
          </div>
          {brlRate && (
            <span className="text-xs text-muted-foreground">
              ~R$ {(balanceUsd * brlRate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          )}
        </div>
        <div>
          <span className="text-muted-foreground text-xs">Rendimento/dia</span>
          <div className="font-semibold text-green-600">
            +{dailyYield.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 })} USD
          </div>
          {brlRate && (
            <span className="text-xs text-muted-foreground">
              ~R$ {(dailyYield * brlRate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          )}
        </div>
      </div>
    </Card>
  );
};

// Approximate SOL price – we use a simple fetch
import { useState, useEffect } from "react";

const useSolPrice = () => {
  const [price, setPrice] = useState<number>(0);
  useEffect(() => {
    fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd')
      .then(r => r.json())
      .then(d => setPrice(d?.solana?.usd ?? 0))
      .catch(() => setPrice(0));
  }, []);
  return price;
};

interface EarnPositionsProps {
  onNavigateTab: (tab: string) => void;
}

export const EarnPositions = ({ onNavigateTab }: EarnPositionsProps) => {
  const { isAuthenticated, walletAddress, login } = useUnifiedWallet();
  const { rate } = useUsdBrlRate();
  const solPrice = useSolPrice();

  // Staking
  const { classicSolEquivalent, premiumSolEquivalent, signTransaction } = useSolanaStaking(walletAddress, undefined as any);

  // RWA
  const { balance: usdyBalance } = useUSDYBalance();
  const { balance: kaminoBalance } = useKaminoLending();
  const { balance: marginfiBalance } = useMarginfiLending();
  const { balance: meteoraBalance } = useMeteoraVault();
  const { balance: mapleBalance } = useMapleLending();

  // Farming
  const { deposits } = useMeteoraFarming();

  if (!isAuthenticated) {
    return (
      <Card className="p-8 text-center space-y-4">
        <Wallet className="h-12 w-12 mx-auto text-muted-foreground" />
        <h2 className="text-xl font-bold">Conecte sua carteira Whaile para ver suas posições</h2>
        <Button onClick={login} size="lg">Conectar carteira</Button>
      </Card>
    );
  }

  // Build position lists
  const stakingPositions = [
    classicSolEquivalent > 0 && { name: 'Rendimento Clássico', balance: classicSolEquivalent, unit: 'SOL', apy: 7, usdMul: solPrice },
    premiumSolEquivalent > 0 && { name: 'Rendimento Premium', balance: premiumSolEquivalent, unit: 'SOL', apy: 8, usdMul: solPrice },
  ].filter(Boolean) as { name: string; balance: number; unit: string; apy: number; usdMul: number }[];

  const farmingPositions = deposits
    .filter(d => d.amount_token_a > 0 || d.amount_token_b > 0)
    .map(d => ({
      name: d.pool,
      balance: d.amount_token_a + d.amount_token_b,
      unit: 'LP',
      apy: 25,
      usdMul: 1,
    }));

  const rwaPositions = [
    usdyBalance > 0 && { name: 'Títulos do Governo Americano', balance: usdyBalance, unit: 'USD', apy: 5, usdMul: 1 },
    kaminoBalance > 0 && { name: 'Renda em Dólar', balance: kaminoBalance, unit: 'USDC', apy: 10, usdMul: 1 },
    marginfiBalance > 0 && { name: 'Renda Inteligente em Dólar', balance: marginfiBalance, unit: 'USDC', apy: 10, usdMul: 1 },
    meteoraBalance > 0 && { name: 'Cofre Digital em Dólar', balance: meteoraBalance, unit: 'USDC', apy: 8, usdMul: 1 },
    mapleBalance > 0 && { name: 'Financie o Mundo', balance: mapleBalance, unit: 'syrupUSDC', apy: 6.5, usdMul: 1 },
  ].filter(Boolean) as { name: string; balance: number; unit: string; apy: number; usdMul: number }[];

  const hasPositions = stakingPositions.length > 0 || farmingPositions.length > 0 || rwaPositions.length > 0;

  // Totals
  const allPositions = [...stakingPositions, ...farmingPositions, ...rwaPositions];
  const totalUsd = allPositions.reduce((sum, p) => sum + p.balance * p.usdMul, 0);
  const totalDailyYieldUsd = allPositions.reduce((sum, p) => sum + (p.balance * p.usdMul * (p.apy / 100) / 365), 0);
  const totalAccumulatedUsd = allPositions.reduce((sum, p) => sum + (p.balance * p.usdMul * (p.apy / 100) / 12), 0);

  if (!hasPositions) {
    return (
      <Card className="p-8 text-center space-y-4">
        <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground" />
        <h2 className="text-xl font-bold">Você ainda não tem posições ativas</h2>
        <p className="text-sm text-muted-foreground">
          Explore as opções e comece a fazer seu dinheiro trabalhar por você.
        </p>
        <Button onClick={() => onNavigateTab('staking')} size="lg">Explorar investimentos</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Resumo Geral</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <span className="text-xs text-muted-foreground">Total investido</span>
            <div className="text-xl font-bold">
              {rate
                ? `R$ ${(totalUsd * rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : `$ ${totalUsd.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            </div>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">Rendimento acumulado total</span>
            <div className="text-xl font-bold text-green-600">
              {rate
                ? `+R$ ${(totalAccumulatedUsd * rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : `+$ ${totalAccumulatedUsd.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            </div>
            <span className="text-xs text-muted-foreground italic">Estimativa mensal</span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">Rendimento hoje</span>
            <div className="text-xl font-bold text-green-600">
              {rate
                ? `+R$ ${(totalDailyYieldUsd * rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : `+$ ${totalDailyYieldUsd.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            </div>
            <span className="text-xs text-muted-foreground italic">Estimativa diária</span>
          </div>
        </div>
      </Card>

      {/* Staking */}
      {stakingPositions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Coins className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Meu Rendimento</h3>
          </div>
          {stakingPositions.map((p, i) => (
            <PositionCard key={i} name={p.name} balance={p.balance} unit={p.unit} apyPercent={p.apy} brlRate={rate} usdMultiplier={p.usdMul} />
          ))}
        </div>
      )}

      {/* Farming */}
      {farmingPositions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Sprout className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Meus Grupos de Investimento</h3>
          </div>
          {farmingPositions.map((p, i) => (
            <PositionCard key={i} name={p.name} balance={p.balance} unit={p.unit} apyPercent={p.apy} brlRate={rate} usdMultiplier={p.usdMul} />
          ))}
        </div>
      )}

      {/* RWA */}
      {rwaPositions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Minha Renda Real</h3>
          </div>
          {rwaPositions.map((p, i) => (
            <PositionCard key={i} name={p.name} balance={p.balance} unit={p.unit} apyPercent={p.apy} brlRate={rate} usdMultiplier={p.usdMul} />
          ))}
        </div>
      )}
    </div>
  );
};
