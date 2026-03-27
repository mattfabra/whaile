import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, TrendingUp, Coins, Sprout, Landmark, AlertTriangle } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useSolanaStaking } from "@/hooks/useSolanaStaking";
import { useUSDYBalance } from "@/hooks/useUSDYBalance";
import { useKaminoLending } from "@/hooks/useKaminoLending";
import { useMarginfiLending } from "@/hooks/useMarginfiLending";
import { useMeteoraVault } from "@/hooks/useMeteoraVault";
import { useMapleLending } from "@/hooks/useMapleLending";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useMeteoraFarming } from "@/hooks/useMeteoraFarming";
import { supabase } from "@/integrations/supabase/client";
import { StakingPositionCard } from "./StakingPositionCard";
import { FarmingPositionCard } from "./FarmingPositionCard";
import { RwaPositionCard, ProtectedPositionCard } from "./RwaPositionCard";

interface PositionCardProps {
  name: string;
  balance: number;
  unit: string;
  apyPercent: number;
  brlRate: number | null;
  usdMultiplier?: number;
}

const PositionCard = ({ name, balance, unit, apyPercent, brlRate, usdMultiplier = 1 }: PositionCardProps) => {
  const balanceUsd = balance * usdMultiplier;
  const dailyYield = balanceUsd * (apyPercent / 100) / 365;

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
          <div className="font-semibold text-accent">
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

interface StakingDepositData {
  totalDeposited: number;
  firstDepositDate: string | null;
}

const useStakingDeposits = (walletAddress: string | null) => {
  const [classicData, setClassicData] = useState<StakingDepositData>({ totalDeposited: 0, firstDepositDate: null });
  const [premiumData, setPremiumData] = useState<StakingDepositData>({ totalDeposited: 0, firstDepositDate: null });

  const fetchDeposits = useCallback(async () => {
    if (!walletAddress) return;
    try {
      const { data } = await supabase
        .from('staking_deposits')
        .select('amount_sol, type, created_at')
        .eq('wallet_address', walletAddress)
        .order('created_at', { ascending: true });

      if (!data) return;

      let classicTotal = 0, classicFirst: string | null = null;
      let premiumTotal = 0, premiumFirst: string | null = null;

      for (const row of data) {
        if (row.type === 'classic') {
          classicTotal += Number(row.amount_sol);
          if (!classicFirst) classicFirst = row.created_at;
        } else if (row.type === 'premium') {
          premiumTotal += Number(row.amount_sol);
          if (!premiumFirst) premiumFirst = row.created_at;
        }
      }

      setClassicData({ totalDeposited: Math.max(0, classicTotal), firstDepositDate: classicFirst });
      setPremiumData({ totalDeposited: Math.max(0, premiumTotal), firstDepositDate: premiumFirst });
    } catch {
      // silent
    }
  }, [walletAddress]);

  useEffect(() => { fetchDeposits(); }, [fetchDeposits]);

  return { classicData, premiumData, refetch: fetchDeposits };
};

interface RwaInvestmentAgg {
  asset: string;
  totalUsdc: number;
  firstDate: string | null;
}

const useRwaInvestments = (walletAddress: string | null) => {
  const [investments, setInvestments] = useState<RwaInvestmentAgg[]>([]);

  const fetchInvestments = useCallback(async () => {
    if (!walletAddress) { setInvestments([]); return; }
    try {
      const { data } = await supabase
        .from('rwa_investments')
        .select('asset, amount_usdc, created_at')
        .eq('wallet_address', walletAddress)
        .order('created_at', { ascending: true });

      if (!data) return;

      const map: Record<string, RwaInvestmentAgg> = {};
      for (const row of data) {
        const a = row.asset;
        if (!map[a]) map[a] = { asset: a, totalUsdc: 0, firstDate: row.created_at };
        map[a].totalUsdc += Number(row.amount_usdc);
      }
      setInvestments(Object.values(map));
    } catch { /* silent */ }
  }, [walletAddress]);

  useEffect(() => { fetchInvestments(); }, [fetchInvestments]);

  const getByAsset = (asset: string) => investments.find(i => i.asset === asset) || null;
  return { investments, getByAsset, refetch: fetchInvestments };
};

interface EarnPositionsProps {
  onNavigateTab: (tab: string) => void;
}

export const EarnPositions = ({ onNavigateTab }: EarnPositionsProps) => {
  const { isAuthenticated, walletAddress, login } = useUnifiedWallet();
  const { rate } = useUsdBrlRate();
  const solPrice = useSolPrice();

  // Staking - on-chain balances + withdraw
  const {
    classicSolEquivalent, premiumSolEquivalent,
    isWithdrawing, withdraw, refreshBalances
  } = useSolanaStaking(walletAddress, undefined as any);

  // Staking - Supabase deposit history
  const { classicData, premiumData, refetch: refetchDeposits } = useStakingDeposits(walletAddress);

  // RWA - on-chain balances
  const { balance: usdyBalance } = useUSDYBalance();
  const { balance: kaminoBalance } = useKaminoLending();
  const { balance: marginfiBalance } = useMarginfiLending();
  const { balance: meteoraBalance } = useMeteoraVault();
  const { balance: mapleBalance } = useMapleLending();

  // RWA - Supabase investment history
  const { getByAsset, refetch: refetchRwa } = useRwaInvestments(walletAddress);

  // Farming
  const {
    userDeposits, pools, poolEarnings, autoCompoundSettings,
    isWithdrawing: isFarmingWithdrawing, withdraw: farmingWithdraw,
    toggleAutoCompound, getPoolDeposit, refreshData: refreshFarming,
  } = useMeteoraFarming();

  if (!isAuthenticated) {
    return (
      <Card className="p-8 text-center space-y-4">
        <Wallet className="h-12 w-12 mx-auto text-muted-foreground" />
        <h2 className="text-xl font-bold">Conecte sua carteira Whaile para ver suas posições</h2>
        <Button onClick={login} size="lg">Conectar carteira</Button>
      </Card>
    );
  }

  // ── PREVIEW MODE — mock data for visualization ──
  const PREVIEW_MODE = true;

  // Mock staking
  const m_classicDeposited = PREVIEW_MODE ? 2 : classicData.totalDeposited;
  const m_classicCurrent = PREVIEW_MODE ? 2.07 : classicSolEquivalent;
  const m_classicDate = PREVIEW_MODE ? '2025-01-01T00:00:00Z' : classicData.firstDepositDate;
  const m_premiumDeposited = PREVIEW_MODE ? 1 : premiumData.totalDeposited;
  const m_premiumCurrent = PREVIEW_MODE ? 1.04 : premiumSolEquivalent;
  const m_premiumDate = PREVIEW_MODE ? '2025-01-15T00:00:00Z' : premiumData.firstDepositDate;

  const hasClassic = PREVIEW_MODE ? true : (classicSolEquivalent > 0 || classicData.totalDeposited > 0);
  const hasPremium = PREVIEW_MODE ? true : (premiumSolEquivalent > 0 || premiumData.totalDeposited > 0);
  const hasStaking = hasClassic || hasPremium;

  const m_solPrice = PREVIEW_MODE ? 150 : solPrice;
  const totalStakingSol = m_classicCurrent + m_premiumCurrent;
  const totalStakingUsd = totalStakingSol * m_solPrice;

  // Withdraw handler
  const handleWithdraw = async (type: 'classic' | 'premium', amount: number) => {
    if (PREVIEW_MODE) return;
    await withdraw(type, amount);
    await refetchDeposits();
    await refreshBalances();
  };

  // Mock farming
  const mockFarming = PREVIEW_MODE ? [
    {
      poolKey: 'SOL/USDT', tokenASymbol: 'SOL', tokenBSymbol: 'USDT',
      depositedA: 1, depositedB: 50, earnings: { tokenA: 0, tokenB: 3.20 },
      depositDate: '2025-02-01T00:00:00Z', lastCompoundAt: '2025-03-25T14:30:00Z',
      autoCompound: true, estimatedApy: 18.5,
    },
    {
      poolKey: 'SOL/USDC', tokenASymbol: 'SOL', tokenBSymbol: 'USDC',
      depositedA: 0.5, depositedB: 25, earnings: { tokenA: 0, tokenB: 1.10 },
      depositDate: '2025-02-15T00:00:00Z', lastCompoundAt: null,
      autoCompound: false, estimatedApy: 15.2,
    },
  ] : null;

  const farmingPoolKeys_real = [...new Set(userDeposits.map(d => d.pool))];
  const farmingAggregated_real = farmingPoolKeys_real.map(poolKey => {
    const deposit = getPoolDeposit(poolKey);
    if (!deposit || (deposit.totalA <= 0 && deposit.totalB <= 0)) return null;
    const poolInfo = pools.find(p => p.key === poolKey);
    const [tokenASymbol, tokenBSymbol] = poolKey.split('/');
    const firstDeposit = userDeposits
      .filter(d => d.pool === poolKey)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())[0];
    return {
      poolKey, tokenASymbol, tokenBSymbol,
      depositedA: deposit.totalA, depositedB: deposit.totalB,
      earnings: poolEarnings[poolKey] ?? null,
      depositDate: firstDeposit?.createdAt ?? null,
      lastCompoundAt: deposit.lastCompoundAt,
      autoCompound: autoCompoundSettings[poolKey] ?? false,
      estimatedApy: poolInfo?.estimatedApy ?? 15,
    };
  }).filter(Boolean) as any[];

  const farmingAggregated = mockFarming ?? farmingAggregated_real;
  const hasFarming = farmingAggregated.length > 0;

  const farmingTotalUsd = farmingAggregated.reduce((s: number, f: any) => {
    const aUsd = f.tokenASymbol === 'SOL' ? f.depositedA * m_solPrice : f.depositedA;
    const bUsd = f.tokenBSymbol === 'SOL' ? f.depositedB * m_solPrice : f.depositedB;
    return s + aUsd + bUsd;
  }, 0);
  const farmingEarningsUsd = farmingAggregated.reduce((s: number, f: any) => {
    const eA = f.earnings?.tokenA ?? 0;
    const eB = f.earnings?.tokenB ?? 0;
    const aUsd = f.tokenASymbol === 'SOL' ? eA * m_solPrice : eA;
    const bUsd = f.tokenBSymbol === 'SOL' ? eB * m_solPrice : eB;
    return s + aUsd + bUsd;
  }, 0);

  // Mock RWA
  const mockRwaCards = PREVIEW_MODE ? [
    { asset: 'USDY', title: 'Títulos do Governo Americano', balance: 205.20, apy: 5, balanceLabel: 'USDC equivalente', invested: 200, firstDate: '2025-01-01T00:00:00Z' },
    { asset: 'MAPLE-SYRUPUSDC', title: 'Financie o Mundo', balance: 103.50, apy: 6.5, balanceLabel: 'USDC equivalente', invested: 100, firstDate: '2025-01-15T00:00:00Z' },
    { asset: 'KAMINO-USDC', title: 'Dólar Todo Dia', balance: 154.10, apy: 10, balanceLabel: 'USDC', invested: 150, firstDate: '2025-02-01T00:00:00Z' },
  ] : null;

  const rwaCards_real = [
    { asset: 'USDY', title: 'Títulos do Governo Americano', balance: usdyBalance, apy: 5, balanceLabel: 'USDC equivalente' },
    { asset: 'MAPLE-SYRUPUSDC', title: 'Financie o Mundo', balance: mapleBalance, apy: 6.5, balanceLabel: 'USDC equivalente' },
    { asset: 'KAMINO-USDC', title: 'Dólar Todo Dia', balance: kaminoBalance, apy: 10, balanceLabel: 'USDC' },
    { asset: 'MARGINFI-USDC', title: 'Dólar com Proteção', balance: marginfiBalance, apy: 10, balanceLabel: 'USDC' },
    { asset: 'METEORA-VAULT-USDC', title: 'Dólar no Piloto Automático', balance: meteoraBalance, apy: 8, balanceLabel: 'USDC' },
  ].map(c => {
    const inv = getByAsset(c.asset);
    const invested = inv?.totalUsdc ?? 0;
    const hasPosition = c.balance > 0 || invested > 0;
    return hasPosition ? { ...c, invested, firstDate: inv?.firstDate ?? null } : null;
  }).filter(Boolean) as any[];

  const rwaCards = mockRwaCards ?? rwaCards_real;

  // Protected investment
  const mockProtected = PREVIEW_MODE ? { protectedInvested: 210, protectedBalance: 216, yieldInvested: 90, yieldBalance: 96.50, date: '2025-02-15T00:00:00Z' } : null;
  const protectedOndo = PREVIEW_MODE ? null : getByAsset('PROTECTED-ONDO');
  const protectedMeteora = PREVIEW_MODE ? null : getByAsset('PROTECTED-METEORA');
  const hasProtected = PREVIEW_MODE ? true : !!(protectedOndo || protectedMeteora);

  const hasRwa = rwaCards.length > 0 || hasProtected;

  // RWA totals
  const rwaTotalUsd = rwaCards.reduce((s: number, c: any) => s + Math.max(c.balance, c.invested), 0)
    + (mockProtected ? mockProtected.protectedInvested + mockProtected.yieldInvested : (protectedOndo?.totalUsdc ?? 0) + (protectedMeteora?.totalUsdc ?? 0));
  const rwaEarningsUsd = rwaCards.reduce((s: number, c: any) => s + Math.max(0, c.balance - c.invested), 0)
    + (mockProtected ? Math.max(0, mockProtected.protectedBalance - mockProtected.protectedInvested) + Math.max(0, mockProtected.yieldBalance - mockProtected.yieldInvested) : 0);

  const hasPositions = hasStaking || hasFarming || hasRwa;

  // Totals for summary
  const totalUsd = totalStakingUsd + farmingTotalUsd + rwaTotalUsd;
  const totalDailyYieldUsd =
    (m_classicCurrent * m_solPrice * 7 / 100 / 365) +
    (m_premiumCurrent * m_solPrice * 8 / 100 / 365) +
    farmingAggregated.reduce((s: number, f: any) => s + ((f.depositedA * (f.tokenASymbol === 'SOL' ? m_solPrice : 1) + f.depositedB * (f.tokenBSymbol === 'SOL' ? m_solPrice : 1)) * (f.estimatedApy / 100) / 365), 0) +
    rwaCards.reduce((s: number, c: any) => s + (Math.max(c.balance, c.invested) * (c.apy / 100) / 365), 0);
  const totalAccumulatedUsd =
    (m_classicCurrent * m_solPrice * 7 / 100 / 12) +
    (m_premiumCurrent * m_solPrice * 8 / 100 / 12) +
    farmingEarningsUsd +
    rwaEarningsUsd;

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

  const fmtBrl = (n: number) =>
    `R$ ${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="space-y-6">
      {/* Preview banner */}
      {PREVIEW_MODE && (
        <div className="flex items-center gap-2 bg-yellow-500/20 border border-yellow-500/40 text-yellow-200 rounded-lg px-4 py-2 text-sm font-medium">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          Modo de visualização — dados de exemplo
        </div>
      )}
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
              {rate ? fmtBrl(totalUsd * rate) : `$ ${totalUsd.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            </div>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">Rendimento acumulado total</span>
            <div className="text-xl font-bold text-accent">
              {rate ? `+${fmtBrl(totalAccumulatedUsd * rate)}` : `+$ ${totalAccumulatedUsd.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            </div>
            <span className="text-xs text-muted-foreground italic">Estimativa mensal</span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground">Rendimento hoje</span>
            <div className="text-xl font-bold text-accent">
              {rate ? `+${fmtBrl(totalDailyYieldUsd * rate)}` : `+$ ${totalDailyYieldUsd.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            </div>
            <span className="text-xs text-muted-foreground italic">Estimativa diária</span>
          </div>
        </div>
      </Card>

      {/* Meu Rendimento - Staking */}
      {hasStaking && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-primary" />
              <h3 className="font-semibold">Meu Rendimento</h3>
            </div>
            <span className="text-xs text-muted-foreground">
              Total: {totalStakingSol.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 })} SOL
              {rate && m_solPrice ? ` — ${fmtBrl(totalStakingUsd * rate)}` : ''}
            </span>
          </div>

          {hasClassic && (
            <StakingPositionCard
              type="classic"
              depositedSol={m_classicDeposited}
              currentSolEquivalent={m_classicCurrent}
              depositDate={m_classicDate}
              solPrice={m_solPrice}
              brlRate={rate}
              apyPercent={7}
              isWithdrawing={PREVIEW_MODE ? false : isWithdrawing}
              onWithdraw={(amount) => handleWithdraw('classic', amount)}
              onNavigateStaking={() => onNavigateTab('staking')}
            />
          )}

          {hasPremium && (
            <StakingPositionCard
              type="premium"
              depositedSol={m_premiumDeposited}
              currentSolEquivalent={m_premiumCurrent}
              depositDate={m_premiumDate}
              solPrice={m_solPrice}
              brlRate={rate}
              apyPercent={8}
              isWithdrawing={PREVIEW_MODE ? false : isWithdrawing}
              onWithdraw={(amount) => handleWithdraw('premium', amount)}
              onNavigateStaking={() => onNavigateTab('staking')}
            />
          )}
        </div>
      )}

      {/* Farming — Meus Grupos de Investimento */}
      {hasFarming && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sprout className="h-4 w-4 text-primary" />
              <h3 className="font-semibold">Meus Grupos de Investimento</h3>
            </div>
            <div className="text-right">
              <span className="text-xs text-muted-foreground block">
                Total: {rate ? fmtBrl(farmingTotalUsd * rate) : `$ ${farmingTotalUsd.toFixed(2)}`}
              </span>
              {farmingEarningsUsd > 0 && (
                <span className="text-xs text-accent block">
                  Rendimento: +{rate ? fmtBrl(farmingEarningsUsd * rate) : `$ ${farmingEarningsUsd.toFixed(2)}`}
                </span>
              )}
            </div>
          </div>
          {farmingAggregated.map((f) => (
            <FarmingPositionCard
              key={f.poolKey}
              poolKey={f.poolKey as any}
              tokenASymbol={f.tokenASymbol}
              tokenBSymbol={f.tokenBSymbol}
              depositedA={f.depositedA}
              depositedB={f.depositedB}
              earnings={f.earnings}
              depositDate={f.depositDate}
              lastCompoundAt={f.lastCompoundAt}
              autoCompound={f.autoCompound}
              solPrice={solPrice}
              brlRate={rate}
              estimatedApy={f.estimatedApy}
              isWithdrawing={isFarmingWithdrawing}
              onWithdraw={() => farmingWithdraw(f.poolKey as any)}
              onToggleAutoCompound={(enabled) => toggleAutoCompound(f.poolKey as any, enabled)}
              onNavigateFarming={() => onNavigateTab('farming')}
            />
          ))}
        </div>
      )}

      {/* RWA — Minha Renda Real */}
      {hasRwa && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-primary" />
              <h3 className="font-semibold">Minha Renda Real</h3>
            </div>
            <div className="text-right">
              <span className="text-xs text-muted-foreground block">
                Total: {rate ? fmtBrl(rwaTotalUsd * rate) : `$ ${rwaTotalUsd.toFixed(2)}`}
              </span>
              {rwaEarningsUsd > 0 && (
                <span className="text-xs text-accent block">
                  Rendimento: +{rate ? fmtBrl(rwaEarningsUsd * rate) : `$ ${rwaEarningsUsd.toFixed(2)}`}
                </span>
              )}
            </div>
          </div>

          {rwaCards.map((c) => (
            <RwaPositionCard
              key={c.asset}
              title={c.title}
              investedUsdc={c.invested}
              currentBalance={c.balance}
              balanceLabel={c.balanceLabel}
              apyPercent={c.apy}
              depositDate={c.firstDate}
              brlRate={rate}
              onInvestMore={() => onNavigateTab('real-yield')}
              onWithdraw={() => onNavigateTab('real-yield')}
            />
          ))}

          {hasProtected && (
            <ProtectedPositionCard
              protectedInvested={mockProtected?.protectedInvested ?? protectedOndo?.totalUsdc ?? 0}
              protectedBalance={mockProtected?.protectedBalance ?? protectedOndo?.totalUsdc ?? 0}
              yieldInvested={mockProtected?.yieldInvested ?? protectedMeteora?.totalUsdc ?? 0}
              yieldBalance={mockProtected?.yieldBalance ?? protectedMeteora?.totalUsdc ?? 0}
              depositDate={mockProtected?.date ?? protectedOndo?.firstDate ?? protectedMeteora?.firstDate ?? null}
              brlRate={rate}
              onInvestMore={() => onNavigateTab('real-yield')}
              onWithdraw={() => onNavigateTab('real-yield')}
            />
          )}
        </div>
      )}
    </div>
  );
};
