import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, TrendingUp, Coins, Sprout, Landmark, Banknote } from "lucide-react";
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
import { LendingPositionCard, BorrowPositionCard } from "./LendingBorrowPositionCards";
import { fetchTokenPrices } from "@/services/solana/kaminoLendingService";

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
  const getLendingPositions = () => investments.filter(i => i.asset.startsWith('KAMINO-LENDING-'));
  return { investments, getByAsset, getLendingPositions, refetch: fetchInvestments };
};

// ─── Borrow positions from Supabase ──────────────────────────────────
interface BorrowPositionData {
  collateralToken: string;
  collateralAmount: number;
  borrowedToken: string;
  borrowedAmount: number;
  interestRate: number;
  createdAt: string;
}

const useBorrowPositions = (walletAddress: string | null) => {
  const [positions, setPositions] = useState<BorrowPositionData[]>([]);

  const fetchPositions = useCallback(async () => {
    if (!walletAddress) { setPositions([]); return; }
    try {
      const { data } = await supabase
        .from('borrow_positions')
        .select('*')
        .eq('wallet_address', walletAddress)
        .order('created_at', { ascending: true });

      if (!data) return;
      setPositions(data.map((r: any) => ({
        collateralToken: r.collateral_token,
        collateralAmount: Number(r.collateral_amount),
        borrowedToken: r.borrowed_token,
        borrowedAmount: Number(r.borrowed_amount),
        interestRate: Number(r.interest_rate),
        createdAt: r.created_at,
      })));
    } catch { /* silent */ }
  }, [walletAddress]);

  useEffect(() => { fetchPositions(); }, [fetchPositions]);

  return { positions, refetch: fetchPositions };
};

// ─── Token prices hook ──────────────────────────────────────────────
const useTokenPrices = () => {
  const [prices, setPrices] = useState<Record<string, number>>({ SOL: 0, USDC: 1, USDT: 1, BTC: 0, ETH: 0 });
  useEffect(() => {
    fetchTokenPrices().then(setPrices).catch(() => {});
  }, []);
  return prices;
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
  const { getByAsset, getLendingPositions, refetch: refetchRwa } = useRwaInvestments(walletAddress);

  // Lending & Borrow
  const { positions: borrowPositions } = useBorrowPositions(walletAddress);
  const tokenPrices = useTokenPrices();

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

  // Staking positions
  const hasClassic = classicSolEquivalent > 0 || classicData.totalDeposited > 0;
  const hasPremium = premiumSolEquivalent > 0 || premiumData.totalDeposited > 0;
  const hasStaking = hasClassic || hasPremium;

  const totalStakingSol = classicSolEquivalent + premiumSolEquivalent;
  const totalStakingUsd = totalStakingSol * solPrice;

  // Withdraw handler
  const handleWithdraw = async (type: 'classic' | 'premium', amount: number) => {
    await withdraw(type, amount);
    await refetchDeposits();
    await refreshBalances();
  };

  // Farming — aggregate by pool key
  const farmingPoolKeys = [...new Set(userDeposits.map(d => d.pool))];
  const farmingAggregated = farmingPoolKeys.map(poolKey => {
    const deposit = getPoolDeposit(poolKey);
    if (!deposit || (deposit.totalA <= 0 && deposit.totalB <= 0)) return null;
    const poolInfo = pools.find(p => p.key === poolKey);
    const [tokenASymbol, tokenBSymbol] = poolKey.split('/');
    const firstDeposit = userDeposits
      .filter(d => d.pool === poolKey)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())[0];

    return {
      poolKey,
      tokenASymbol,
      tokenBSymbol,
      depositedA: deposit.totalA,
      depositedB: deposit.totalB,
      earnings: poolEarnings[poolKey] ?? null,
      depositDate: firstDeposit?.createdAt ?? null,
      lastCompoundAt: deposit.lastCompoundAt,
      autoCompound: autoCompoundSettings[poolKey] ?? false,
      estimatedApy: poolInfo?.estimatedApy ?? 15,
    };
  }).filter(Boolean) as { poolKey: string; tokenASymbol: string; tokenBSymbol: string; depositedA: number; depositedB: number; earnings: any; depositDate: string | null; lastCompoundAt: string | null; autoCompound: boolean; estimatedApy: number }[];

  const hasFarming = farmingAggregated.length > 0;

  // Farming totals in USD
  const farmingTotalUsd = farmingAggregated.reduce((s, f: any) => {
    const aUsd = f.tokenASymbol === 'SOL' ? f.depositedA * solPrice : f.depositedA;
    const bUsd = f.tokenBSymbol === 'SOL' ? f.depositedB * solPrice : f.depositedB;
    return s + aUsd + bUsd;
  }, 0);
  const farmingEarningsUsd = farmingAggregated.reduce((s, f: any) => {
    const eA = f.earnings?.tokenA ?? 0;
    const eB = f.earnings?.tokenB ?? 0;
    const aUsd = f.tokenASymbol === 'SOL' ? eA * solPrice : eA;
    const bUsd = f.tokenBSymbol === 'SOL' ? eB * solPrice : eB;
    return s + aUsd + bUsd;
  }, 0);

  // RWA positions — build from on-chain balances + Supabase history
  const rwaCards = [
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
  }).filter(Boolean) as { asset: string; title: string; balance: number; apy: number; balanceLabel: string; invested: number; firstDate: string | null }[];

  // Protected investment (combined card)
  const protectedOndo = getByAsset('PROTECTED-ONDO');
  const protectedMeteora = getByAsset('PROTECTED-METEORA');
  const hasProtected = !!(protectedOndo || protectedMeteora);

  const hasRwa = rwaCards.length > 0 || hasProtected;

  // RWA totals
  const rwaTotalUsd = rwaCards.reduce((s, c) => s + Math.max(c.balance, c.invested), 0)
    + (protectedOndo?.totalUsdc ?? 0) + (protectedMeteora?.totalUsdc ?? 0);
  const rwaEarningsUsd = rwaCards.reduce((s, c) => s + Math.max(0, c.balance - c.invested), 0);

  // Lending positions (from rwa_investments with KAMINO-LENDING- prefix)
  const lendingPositions = getLendingPositions().map(inv => {
    const token = inv.asset.replace('KAMINO-LENDING-', '');
    const priceUsd = tokenPrices[token] ?? 1;
    const daysSince = inv.firstDate ? Math.max(0, (Date.now() - new Date(inv.firstDate).getTime()) / (1000 * 60 * 60 * 24)) : 0;
    const apy = ({ SOL: 3, USDC: 8, USDT: 7, BTC: 2, ETH: 2.5 } as Record<string, number>)[token] ?? 5;
    const yieldAmount = inv.totalUsdc * (apy / 100) * (daysSince / 365);
    return { token, amount: inv.totalUsdc, firstDate: inv.firstDate, priceUsd, yieldUsd: yieldAmount * priceUsd, valueUsd: inv.totalUsdc * priceUsd };
  });
  const hasLending = lendingPositions.length > 0;

  // Borrow totals
  const hasBorrow = borrowPositions.length > 0;
  const borrowTotalUsd = borrowPositions.reduce((s, b) => s + b.borrowedAmount * (tokenPrices[b.borrowedToken] ?? 1), 0);

  const lendingTotalUsd = lendingPositions.reduce((s, l) => s + l.valueUsd, 0);
  const lendingEarningsUsd = lendingPositions.reduce((s, l) => s + l.yieldUsd, 0);

  const hasLendingBorrow = hasLending || hasBorrow;

  const hasPositions = hasStaking || hasFarming || hasRwa || hasLendingBorrow;

  // Totals for summary
  const totalUsd = totalStakingUsd + farmingTotalUsd + rwaTotalUsd + lendingTotalUsd + borrowTotalUsd;
  const totalDailyYieldUsd =
    (classicSolEquivalent * solPrice * 7 / 100 / 365) +
    (premiumSolEquivalent * solPrice * 8 / 100 / 365) +
    farmingAggregated.reduce((s, f: any) => s + ((f.depositedA * (f.tokenASymbol === 'SOL' ? solPrice : 1) + f.depositedB * (f.tokenBSymbol === 'SOL' ? solPrice : 1)) * (f.estimatedApy / 100) / 365), 0) +
    rwaCards.reduce((s, c) => s + (Math.max(c.balance, c.invested) * (c.apy / 100) / 365), 0) +
    lendingPositions.reduce((s, l) => {
      const apy = ({ SOL: 3, USDC: 8, USDT: 7, BTC: 2, ETH: 2.5 } as Record<string, number>)[l.token] ?? 5;
      return s + (l.valueUsd * (apy / 100) / 365);
    }, 0);
  const totalAccumulatedUsd =
    (classicSolEquivalent * solPrice * 7 / 100 / 12) +
    (premiumSolEquivalent * solPrice * 8 / 100 / 12) +
    farmingEarningsUsd +
    rwaEarningsUsd +
    lendingEarningsUsd;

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
              {rate && solPrice ? ` — ${fmtBrl(totalStakingUsd * rate)}` : ''}
            </span>
          </div>

          {hasClassic && (
            <StakingPositionCard
              type="classic"
              depositedSol={classicData.totalDeposited}
              currentSolEquivalent={classicSolEquivalent}
              depositDate={classicData.firstDepositDate}
              solPrice={solPrice}
              brlRate={rate}
              apyPercent={7}
              isWithdrawing={isWithdrawing}
              onWithdraw={(amount) => handleWithdraw('classic', amount)}
              onNavigateStaking={() => onNavigateTab('staking')}
            />
          )}

          {hasPremium && (
            <StakingPositionCard
              type="premium"
              depositedSol={premiumData.totalDeposited}
              currentSolEquivalent={premiumSolEquivalent}
              depositDate={premiumData.firstDepositDate}
              solPrice={solPrice}
              brlRate={rate}
              apyPercent={8}
              isWithdrawing={isWithdrawing}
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

      {/* Meus Empréstimos — Lending & Borrow */}
      {hasLendingBorrow && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Banknote className="h-4 w-4 text-primary" />
              <h3 className="font-semibold">Meus Empréstimos</h3>
            </div>
            <div className="text-right">
              {hasLending && (
                <span className="text-xs text-muted-foreground block">
                  Emprestado: {rate ? fmtBrl(lendingTotalUsd * rate) : `$ ${lendingTotalUsd.toFixed(2)}`}
                </span>
              )}
              {lendingEarningsUsd > 0 && (
                <span className="text-xs text-accent block">
                  Rendimento: +{rate ? fmtBrl(lendingEarningsUsd * rate) : `$ ${lendingEarningsUsd.toFixed(2)}`}
                </span>
              )}
              {hasBorrow && (
                <span className="text-xs text-muted-foreground block">
                  Empréstimos ativos: {rate ? fmtBrl(borrowTotalUsd * rate) : `$ ${borrowTotalUsd.toFixed(2)}`}
                </span>
              )}
            </div>
          </div>

          {/* Sub-seção: Dinheiro Emprestado */}
          {hasLending && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Dinheiro Emprestado</h4>
              {lendingPositions.map((pos) => (
                <LendingPositionCard
                  key={pos.token}
                  token={pos.token}
                  depositedAmount={pos.amount}
                  depositDate={pos.firstDate}
                  brlRate={rate}
                  tokenPriceUsd={pos.priceUsd}
                />
              ))}
            </div>
          )}

          {/* Sub-seção: Empréstimos Ativos */}
          {hasBorrow && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Empréstimos Ativos</h4>
              {borrowPositions.map((pos, idx) => (
                <BorrowPositionCard
                  key={`borrow-${idx}`}
                  collateralToken={pos.collateralToken}
                  collateralAmount={pos.collateralAmount}
                  borrowedToken={pos.borrowedToken}
                  borrowedAmount={pos.borrowedAmount}
                  interestRate={pos.interestRate}
                  borrowDate={pos.createdAt}
                  brlRate={rate}
                  collateralPriceUsd={tokenPrices[pos.collateralToken] ?? 1}
                  borrowedPriceUsd={tokenPrices[pos.borrowedToken] ?? 1}
                />
              ))}
            </div>
          )}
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
              protectedInvested={protectedOndo?.totalUsdc ?? 0}
              protectedBalance={protectedOndo?.totalUsdc ?? 0}
              yieldInvested={protectedMeteora?.totalUsdc ?? 0}
              yieldBalance={protectedMeteora?.totalUsdc ?? 0}
              depositDate={protectedOndo?.firstDate ?? protectedMeteora?.firstDate ?? null}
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
