/**
 * usePositionsSnapshot
 *
 * Lightweight read-only aggregator that surfaces position totals to consumers
 * outside the Posições page (Portfolio summary, Whaile chat). It composes the
 * existing per-category hooks; each section still owns its own loading/error.
 *
 * Replaces the legacy monolithic `useEarnPositions` hook.
 */
import { useMemo } from "react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useSolanaStaking } from "@/hooks/useSolanaStaking";
import { useMeteoraFarming } from "@/hooks/useMeteoraFarming";
import { useMeteoraLiquidity } from "@/hooks/useMeteoraLiquidity";
import { useKaminoUsdc } from "@/hooks/rwa/useKaminoUsdc";
import { useOndoUsdyDR } from "@/hooks/rwa/useOndoUsdyDR";
import { useMapleSyrup } from "@/hooks/rwa/useMapleSyrup";
import { useProtectedRwa } from "@/hooks/rwa/useProtectedRwa";
import { usePaxgGold } from "@/hooks/rwa/usePaxgGold";
import { useJupiterEarn } from '@/hooks/rwa/useJupiterEarn';
import { useKaminoLendingPositions } from "@/hooks/lending/useKaminoLendingPositions";
import { useSolUsdPrice } from "@/hooks/positions/useSolUsdPrice";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useLiveApyRates } from "@/hooks/useLiveApyRates";
import { getOrSetFirstSeen, getStickyDate } from "@/utils/positionFirstSeen";
import { resolveInvestedBrl } from "@/utils/investedBasis";
import { LIQUIDITY_RENT_DEPOSIT_SOL } from "@/services/solana/liquidityRules";
import { useLiquidityRangeAlerts } from "@/hooks/positions/useLiquidityRangeAlerts";
import { previousMarketValue } from "@/utils/portfolioMarketChange";
import { useKaminoJlp } from '@/hooks/lending/useKaminoJlp';
import { useJupiterLendingBasis } from './useJupiterLendingBasis';
import { KAMINO_JLP } from '@/services/solana/kaminoJlpRules';

export interface LiquidityPositionLite {
  id: string;
  poolKey: string;
  tokenASymbol: string;
  tokenBSymbol: string;
  currentA: number;
  currentB: number;
  earningsA: number;
  earningsB: number;
  depositedA: number;
  depositedB: number;
  /** Caução (rent) de SOL travada pela conta da posição — volta ao resgatar. */
  lockedRentSol: number;
  /** Preço saiu da faixa da posição: dinheiro seguro, mas parado (sem render). */
  outOfRange: boolean;
  /** Data do primeiro aporte (banco, com fallback local travado) — igual ao card */
  firstDepositAt: string | null;
  /** "Investido" em reais CONGELADO — exatamente o número do card de Posições */
  investedBrl: number | null;
  /** "Vale hoje" em USD = tokens na pool + taxas acumuladas — igual ao card */
  currentUsd: number;
  /** Rendimento real (somente taxas do pool) em USD — igual ao card */
  earningsUsd: number;
}


export interface PositionsSnapshot {
  isAuthenticated: boolean;
  walletAddress: string | null;
  brlRate: number | null;
  solPrice: number | null;
  isReady: boolean;
  isDiscoveringLiquidity: boolean;
  jupiterEarnReadUnavailable: boolean;
  kaminoJlpReadUnavailable: boolean;
  liquidityPositions: LiquidityPositionLite[];
  stakingPositions: Array<{
    id: string;
    type: "classic" | "premium";
    title: string;
    tokenBalance: number;
    solEquivalent: number;
    principalSol: number;
    earningsSol: number;
    /** Principal investido em USD (derivado da base em reais congelada) — igual ao card */
    investedUsd: number;
    /** "Investido" em reais CONGELADO — exatamente o número do card de Posições */
    investedBrl: number | null;
    /** Valor de mercado atual em USD — igual ao card */
    currentUsd: number;
    /** Variação real COM SINAL (mercado − investido) — igual ao card */
    variationUsd: number;
    firstDepositAt: string | null;
    daysActive: number;
    apy: number;
  }>;
  farmingPositions: Array<{
    id: string;
    poolKey: string;
    tokenASymbol: string;
    tokenBSymbol: string;
    depositedA: number;
    depositedB: number;
    earningsA: number;
    earningsB: number;
  }>;
  rwaPositions: Array<{
    id: string;
    asset: string;
    productKey: "kamino" | "ondo-dr" | "maple" | "protected" | "gold" | "jupiter-earn-usdc-main";
    /** Principal investido (USD) */
    balance: number;
    /** Valor de mercado atual (USD) — mesmo número exibido na UI */
    currentValueUsd: number;
    apy: number;
    firstDepositAt: string | null;
    daysActive: number;
    /** Variação real com sinal (mercado − investido) */
    yieldUsd: number;
  }>;
  lendingPositions: Array<{
    id: string;
    productKey?: string;
    obligation?: string;
    token: string;
    amount: number;
    apy: number;
    principal: number;
    earningsAmount: number;
    principalKnown?: boolean;
    firstDepositAt?: string | null;
    daysActive?: number | null;
  }>;
  summary: {
    totalCurrentUsd: number;
    liquidityCurrentUsd: number;
    liquidityMarketUsd: number;

    farmingCurrentUsd: number;
    stakingCurrentUsd: number;
    rwaCurrentUsd: number;
    lendingCurrentUsd: number;
    /** Rendimento estimado gerado pelas posições nas últimas 24h (USD). */
    dailyYieldUsd: number;
    /** Current positions repriced at 24h-ago prices. No APY earnings added. */
    prevTotalUsd: number;
    marketChangeReady: boolean;
  };
}

export const usePositionsSnapshot = (): PositionsSnapshot => {
  const { isAuthenticated, address } = useUnifiedWallet();
  const { rate } = useUsdBrlRate();
  const solPrice = useSolUsdPrice();
  // Variação de 24h dos ativos que oscilam dentro das posições.
  const { getPriceBySymbol } = useCryptoPrices();
  const tokenUsd = (sym: string, amt: number, px: number | null) =>
    amt * (sym === "SOL" ? px ?? 0 : getPriceBySymbol(sym)?.price ?? 0);


  // Pass nulls for staking sign fns — read-only consumers don't withdraw.
  const staking = useSolanaStaking(address, null, null);
  const farming = useMeteoraFarming();
  const liquidity = useMeteoraLiquidity();
  const kamino = useKaminoUsdc();
  const ondoDR = useOndoUsdyDR();
  const maple = useMapleSyrup();
  const protectedRwa = useProtectedRwa();
  const gold = usePaxgGold();
  const jupiter = useJupiterEarn();
  const jupiterBasis = useJupiterLendingBasis(address, jupiter.position);
  const jlp = useKaminoJlp();
  const kaminoLending = useKaminoLendingPositions(address);
  const liveApy = useLiveApyRates();

  const isReady =
    (!isAuthenticated || !address) ||
    (rate !== null &&
      solPrice !== null &&
      !staking.isLoading &&
      !liquidity.isDiscovering &&
      !farming.isLoading &&
      kamino.isReady !== false &&
      ondoDR.isReady !== false &&
      maple.isReady !== false &&
      protectedRwa.isReady !== false &&
      gold.isReady !== false &&
      kaminoLending.isReady !== false);

  const liquidityPositions = useMemo<LiquidityPositionLite[]>(() => {
    const items: LiquidityPositionLite[] = [];
    const seen = new Set<string>();
    const px = solPrice;

    // Mesmos números do card: "vale hoje" = tokens na pool + taxas acumuladas,
    // "investido" = base em reais congelada (banco > base local).
    const finish = (
      base: Omit<LiquidityPositionLite, "firstDepositAt" | "investedBrl" | "currentUsd" | "earningsUsd">,
      firstDepositAtRaw: string | null,
      investedBrlFromDb: number | null,
    ): LiquidityPositionLite => {
      const poolUsd =
        tokenUsd(base.tokenASymbol, base.currentA, px) + tokenUsd(base.tokenBSymbol, base.currentB, px);
      const earningsUsd =
        tokenUsd(base.tokenASymbol, base.earningsA, px) + tokenUsd(base.tokenBSymbol, base.earningsB, px);
      const currentUsd = poolUsd + earningsUsd;
      const firstDepositAt =
        getStickyDate(address, `liq:${base.poolKey}`, firstDepositAtRaw) ??
        getOrSetFirstSeen(address, `liq:${base.poolKey}`, currentUsd > 0);
      const investedBrl = resolveInvestedBrl(
        address,
        `liq:${base.poolKey}`,
        investedBrlFromDb && investedBrlFromDb > 0 ? investedBrlFromDb : null,
        rate && poolUsd > 0 ? poolUsd * rate : null,
      );
      return { ...base, firstDepositAt, investedBrl, currentUsd, earningsUsd };
    };

    // PRIMARY: on-chain positions (sempre que houver valor real)
    for (const [poolKey, pos] of Object.entries(liquidity.onChainPositions)) {
      if (!pos) continue;
      const hasValue =
        (pos.totalTokenA ?? 0) > 0 ||
        (pos.totalTokenB ?? 0) > 0 ||
        (pos.feeA ?? 0) > 0 ||
        (pos.feeB ?? 0) > 0;
      if (!hasValue) continue;

      const dep = liquidity.userDeposits.find((d) => d.pool === poolKey);
      const poolInfo = liquidity.pools.find((p) => p.key === poolKey);
      const depA = dep?.totalA ?? pos.totalTokenA;
      const depB = dep?.totalB ?? pos.totalTokenB;
      seen.add(poolKey);
      items.push(
        finish(
          {
            id: `liquidity-${poolKey}`,
            poolKey,
            tokenASymbol: poolInfo?.tokenA.symbol ?? poolKey.split("/")[0],
            tokenBSymbol: poolInfo?.tokenB.symbol ?? poolKey.split("/")[1],
            currentA: pos.totalTokenA,
            currentB: pos.totalTokenB,
            // Rendimento REAL = apenas taxas acumuladas do pool (fees).
            // Diferença de saldo vem do rebalanceamento da faixa, não é lucro.
            earningsA: pos.feeA ?? 0,
            earningsB: pos.feeB ?? 0,
            depositedA: depA,
            depositedB: depB,
            // Caução travada na conta da posição DLMM: sai da carteira ao abrir e
            // volta ao encerrar. Precisa continuar contando no Portfolio Value.
            lockedRentSol: LIQUIDITY_RENT_DEPOSIT_SOL,
            outOfRange: !!(pos as any).outOfRange,
          },
          (dep as any)?.createdAt ?? null,
          (dep as any)?.investedBrl ?? null,
        ),
      );
    }

    // SECONDARY: depósitos Supabase sem contraparte on-chain
    for (const dep of liquidity.userDeposits) {
      if (seen.has(dep.pool)) continue;
      if (dep.totalA <= 0 && dep.totalB <= 0) continue;
      const poolInfo = liquidity.pools.find((p) => p.key === dep.pool);
      items.push(
        finish(
          {
            id: `liquidity-${dep.pool}`,
            poolKey: dep.pool,
            tokenASymbol: poolInfo?.tokenA.symbol ?? dep.pool.split("/")[0],
            tokenBSymbol: poolInfo?.tokenB.symbol ?? dep.pool.split("/")[1],
            currentA: dep.totalA,
            currentB: dep.totalB,
            earningsA: 0,
            earningsB: 0,
            depositedA: dep.totalA,
            depositedB: dep.totalB,
            lockedRentSol: 0,
            outOfRange: false,
          },
          (dep as any)?.createdAt ?? null,
          (dep as any)?.investedBrl ?? null,
        ),
      );
    }

    return items;

  }, [liquidity.userDeposits, liquidity.onChainPositions, liquidity.pools, address, rate, solPrice, getPriceBySymbol]);

  // Avisa no WhatsApp quando alguma posição sai da faixa (dedupe de 24h).
  useLiquidityRangeAlerts(address ?? null, liquidityPositions);

  const stakingPositions = useMemo(() => {
    const items: PositionsSnapshot["stakingPositions"] = [];
    const STAKING_APY: Record<"classic" | "premium", number> = {
      classic: liveApy.staking.bsol,
      premium: liveApy.staking.jitosol,
    };
    const daysFrom = (iso: string | null) =>
      iso ? Math.max(0, (Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24)) : 0;
    const px = solPrice ?? 0;

    if (staking.classicBalance > 1e-6 || staking.classicSolEquivalent > 1e-6) {
      // Mesma data-base do card: DB, com fallback local "primeira vez que vimos".
      const firstDepositAt =
        getStickyDate(address, "staking:classic", staking.classicFirstDepositAt) ??
        getOrSetFirstSeen(address, "staking:classic", staking.classicSolEquivalent > 0);
      const days = daysFrom(firstDepositAt);
      const apy = STAKING_APY.classic;
      const onChainEarn = Math.max(0, staking.classicEarnings || 0);
      const principalSol = staking.classicPrincipalSol || 0;
      const investedRaw = principalSol * px;
      const investedBrl = resolveInvestedBrl(
        address,
        "staking:classic",
        staking.classicInvestedBrl ?? null,
        rate && investedRaw > 0 ? investedRaw * rate : null,
      );
      const investedUsd = investedBrl && rate ? investedBrl / rate : investedRaw;
      const currentUsd = staking.classicSolEquivalent * px;
      // Idêntico ao card de Posições: variação real COM SINAL.
      const variationUsd = investedUsd > 0 ? currentUsd - investedUsd : onChainEarn * px;
      items.push({
        id: "staking-classic",
        type: "classic",
        title: "BlazeStake SOL",
        tokenBalance: staking.classicBalance,
        solEquivalent: staking.classicSolEquivalent,
        principalSol,
        earningsSol: onChainEarn,
        investedUsd,
        investedBrl,
        currentUsd,
        variationUsd,
        firstDepositAt,
        daysActive: days,
        apy,
      });
    }

    if (staking.premiumBalance > 1e-6 || staking.premiumSolEquivalent > 1e-6) {
      const firstDepositAt =
        getStickyDate(address, "staking:premium", staking.premiumFirstDepositAt) ??
        getOrSetFirstSeen(address, "staking:premium", staking.premiumSolEquivalent > 0);
      const days = daysFrom(firstDepositAt);
      const apy = STAKING_APY.premium;
      const onChainEarn = Math.max(0, staking.premiumEarnings || 0);
      const principalSol = staking.premiumPrincipalSol || 0;
      const investedRaw = principalSol * px;
      const investedBrl = resolveInvestedBrl(
        address,
        "staking:premium",
        staking.premiumInvestedBrl ?? null,
        rate && investedRaw > 0 ? investedRaw * rate : null,
      );
      const investedUsd = investedBrl && rate ? investedBrl / rate : investedRaw;
      const currentUsd = staking.premiumSolEquivalent * px;
      const variationUsd = investedUsd > 0 ? currentUsd - investedUsd : onChainEarn * px;
      items.push({
        id: "staking-premium",
        type: "premium",
        title: "Jito Staked SOL",
        tokenBalance: staking.premiumBalance,
        solEquivalent: staking.premiumSolEquivalent,
        principalSol,
        earningsSol: onChainEarn,
        investedUsd,
        investedBrl,
        currentUsd,
        variationUsd,
        firstDepositAt,
        daysActive: days,
        apy,
      });
    }
    return items;
  }, [
    address, solPrice, rate,
    staking.classicBalance, staking.classicSolEquivalent, staking.classicPrincipalSol, staking.classicEarnings, staking.classicFirstDepositAt, staking.classicInvestedBrl,
    staking.premiumBalance, staking.premiumSolEquivalent, staking.premiumPrincipalSol, staking.premiumEarnings, staking.premiumFirstDepositAt, staking.premiumInvestedBrl,
    liveApy.staking.bsol, liveApy.staking.jitosol,
  ]);


  const farmingPositions = useMemo(() => {
    const uniquePools = [
      ...new Set(
        farming.userDeposits
          .filter((d) => !d.pool.startsWith("liq-"))
          .map((d) => d.pool),
      ),
    ];
    return uniquePools
      .map((poolKey) => {
        const agg = farming.getPoolDeposit(poolKey);
        if (!agg || (agg.totalA <= 0 && agg.totalB <= 0)) return null;
        const [tokenASymbol, tokenBSymbol] = poolKey.split("/");
        return {
          id: `farming-${poolKey}`,
          poolKey,
          tokenASymbol,
          tokenBSymbol,
          depositedA: agg.totalA,
          depositedB: agg.totalB,
          earningsA: farming.poolEarnings[poolKey]?.tokenA ?? 0,
          earningsB: farming.poolEarnings[poolKey]?.tokenB ?? 0,
        };
      })
      .filter(Boolean) as PositionsSnapshot["farmingPositions"];
  }, [farming.userDeposits, farming.getPoolDeposit, farming.poolEarnings]);

  const rwaPositions = useMemo(() => {
    const items: PositionsSnapshot["rwaPositions"] = [];
    const mk = (
      id: string,
      productKey: "kamino" | "ondo-dr" | "maple" | "protected" | "gold",
      asset: string,
      balance: number,
      apy: number,
      firstDepositAtRaw: string | null,
      overrideYieldUsd?: number,
      currentValueUsd?: number,
    ) => {
      // Mesma data-base do card de Posições: DB, com fallback local.
      const firstDepositAt =
        getStickyDate(address, `rwa:${productKey}`, firstDepositAtRaw) ??
        getOrSetFirstSeen(address, `rwa:${productKey}`, balance > 0);
      const days = firstDepositAt
        ? Math.max(0, (Date.now() - new Date(firstDepositAt).getTime()) / (1000 * 60 * 60 * 24))
        : 0;
      // Rendimento REAL on-chain apenas. Sem fallback linear —
      // "o que você vê é o que resgata".
      const marketUsd = currentValueUsd && currentValueUsd > 0 ? currentValueUsd : balance;
      const yieldUsd = overrideYieldUsd ?? marketUsd - balance;
      items.push({
        id, productKey, asset, balance, currentValueUsd: marketUsd,
        apy, firstDepositAt, daysActive: days, yieldUsd,
      });
    };
    if (ondoDR.balance > 0) mk("rwa-ONDO-USDY-DR", "ondo-dr", "Dólar Rendendo", ondoDR.balance, ondoDR.apy, ondoDR.firstDepositAt, ondoDR.variationUsd, ondoDR.currentValueUsd);
    if (maple.balance > 0) mk("rwa-MAPLE-SYRUPUSDC", "maple", "Crédito Privado Americano", maple.balance, maple.apy, maple.firstDepositAt, maple.variationUsd, maple.currentValueUsd);
    if (gold.balance > 0) mk("rwa-PAXG-GOLD", "gold", "Ouro Digital", gold.balance, gold.apy, gold.firstDepositAt, gold.variationUsd, gold.currentValueUsd);
    if (protectedRwa.balance > 0) mk("rwa-PROTECTED", "protected", "Investimento Protegido", protectedRwa.balance, protectedRwa.apy, protectedRwa.firstDepositAt, protectedRwa.variationUsd, protectedRwa.currentValueUsd);
    // Evita USDC legado + lending USDC do mesmo mercado Kamino no patrimônio.
    const lendingAlreadyHasUsdc = (kaminoLending.positions || []).some((p) => p.token === 'USDC' && p.amount > 0);
    if (kamino.balance > 0 && !lendingAlreadyHasUsdc) {
      mk("rwa-KAMINO-USDC", "kamino", "Dólar Rendendo (Kamino - legado)", kamino.balance, kamino.apy, kamino.firstDepositAt, kamino.variationUsd, kamino.currentValueUsd);
    }
    return items;
  }, [
    address,
    ondoDR.balance, ondoDR.apy, ondoDR.firstDepositAt, ondoDR.variationUsd, ondoDR.currentValueUsd,
    kamino.balance, kamino.apy, kamino.firstDepositAt, kamino.variationUsd, kamino.currentValueUsd,
    kaminoLending.positions,
    maple.balance, maple.apy, maple.firstDepositAt, maple.variationUsd, maple.currentValueUsd,
    protectedRwa.balance, protectedRwa.apy, protectedRwa.firstDepositAt, protectedRwa.variationUsd, protectedRwa.currentValueUsd,
    gold.balance, gold.apy, gold.firstDepositAt, gold.variationUsd, gold.currentValueUsd,
  ]);

  const lendingPositions = useMemo(() => {
    const items: PositionsSnapshot['lendingPositions'] = (kaminoLending.positions || [])
      .filter((p) => p.amount > 0)
      .map((p) => {
        // Kamino supply APY ao vivo (Kamino market metrics API).
        const SUPPLY_APY: Record<string, number> = {
          USDC: liveApy.lending.usdc,
          USDT: liveApy.lending.usdt,
          SOL: liveApy.lending.sol,
        };
        return {
          id: `lending-${p.token}`,
          token: p.token,
          amount: p.amount,
          apy: SUPPLY_APY[p.token] ?? 0,
          principal: p.principal || 0,
          earningsAmount: Math.max(0, p.earningsAmount || 0),
        };
      });
    if (jupiter.position && BigInt(jupiter.position.assets) > 0n) items.push({
      id: `jupiter-earn-usdc-main:${address}`, productKey: 'jupiter-earn-usdc-main', token: 'USDC',
      amount: Number(jupiter.position.assets) / 1e6, apy: jupiter.position.annualRate ?? NaN,
      principal: jupiterBasis.data?.principal ?? NaN, principalKnown: jupiterBasis.data?.principal != null,
      earningsAmount: jupiterBasis.data?.earningsAmount ?? NaN,
      firstDepositAt: jupiterBasis.data?.firstDepositAt ?? null, daysActive: jupiterBasis.data?.daysActive ?? null,
    });
    if (jlp.position && BigInt(jlp.position.assets) > 0n) items.push({ id: KAMINO_JLP.key, productKey: KAMINO_JLP.key, obligation: jlp.position.obligation, token: 'USDC', amount: Number(jlp.position.assets) / 1e6, apy: jlp.position.annualRate ?? NaN, principal: NaN, earningsAmount: NaN });
    return items;
  }, [address, jupiter.position, jupiterBasis.data, kaminoLending.positions, jlp.position, liveApy.lending.usdc, liveApy.lending.usdt, liveApy.lending.sol]);

  const summary = useMemo(() => {
    // Valor "de mercado" das posições de liquidez = tokens na pool + taxas
    // acumuladas. É o mesmo número exibido na aba Posições E o mesmo que
    // exploradores (Solscan) mostram. A caução (rent) da conta DLMM NÃO entra:
    // é um valor travado pela rede, estimado, e contá-lo inflava o saldo total.
    const liquidityMarketUsd = liquidityPositions.reduce(
      (sum, p) =>
        sum +
        tokenUsd(p.tokenASymbol, p.currentA, solPrice) +
        tokenUsd(p.tokenBSymbol, p.currentB, solPrice) +
        tokenUsd(p.tokenASymbol, p.earningsA, solPrice) +
        tokenUsd(p.tokenBSymbol, p.earningsB, solPrice),
      0,
    );
    const liquidityCurrentUsd = liquidityMarketUsd;


    const stakingCurrentUsd = stakingPositions.reduce(

      (sum, s) => sum + s.solEquivalent * (solPrice ?? 0),
      0,
    );
    const farmingCurrentUsd = farmingPositions.reduce(
      (sum, p) =>
        sum +
        tokenUsd(p.tokenASymbol, p.depositedA + p.earningsA, solPrice) +
        tokenUsd(p.tokenBSymbol, p.depositedB + p.earningsB, solPrice),
      0,
    );
    const rwaCurrentUsd = rwaPositions.reduce((sum, r) => sum + r.currentValueUsd, 0);
    const lendingCurrentUsd = lendingPositions.reduce(
      (sum, l) => sum + tokenUsd(l.token, l.amount, solPrice),
      0,
    );
    // Rendimento gerado pelas posições nas últimas 24h (estimativa via APY
    // real de cada produto). Serve para que a variação diária do Portfolio
    // Value reflita também o que as posições renderam, não só o preço dos tokens.
    const perDay = (usd: number, apy: number) => (usd > 0 && apy > 0 ? (usd * (apy / 100)) / 365 : 0);

    const liquidityDailyYieldUsd = liquidityPositions.reduce((sum, p) => {
      const poolApy = liquidity.pools.find((pool) => pool.key === p.poolKey)?.estimatedApy ?? 0;
      const marketUsd =
        tokenUsd(p.tokenASymbol, p.currentA, solPrice) + tokenUsd(p.tokenBSymbol, p.currentB, solPrice);
      return sum + perDay(marketUsd, poolApy);
    }, 0);
    const stakingDailyYieldUsd = stakingPositions.reduce(
      (sum, s) => sum + perDay(s.solEquivalent * (solPrice ?? 0), s.apy),
      0,
    );
    const farmingDailyYieldUsd = farmingPositions.reduce((sum, p) => {
      const poolApy = liquidity.pools.find((pool) => pool.key === p.poolKey)?.estimatedApy ?? 0;
      const marketUsd =
        tokenUsd(p.tokenASymbol, p.depositedA + p.earningsA, solPrice) +
        tokenUsd(p.tokenBSymbol, p.depositedB + p.earningsB, solPrice);
      return sum + perDay(marketUsd, poolApy);
    }, 0);
    const rwaDailyYieldUsd = rwaPositions.reduce((sum, r) => sum + (Number.isFinite(r.apy) ? perDay(r.currentValueUsd, r.apy) : 0), 0);
    const lendingDailyYieldUsd = lendingPositions.reduce(
      (sum, l) => sum + perDay(tokenUsd(l.token, l.amount, solPrice), l.apy),
      0,
    );

    const dailyYieldUsd =
      liquidityDailyYieldUsd +
      stakingDailyYieldUsd +
      farmingDailyYieldUsd +
      rwaDailyYieldUsd +
      lendingDailyYieldUsd;

    const totalCurrentUsd =
      liquidityCurrentUsd + stakingCurrentUsd + farmingCurrentUsd + rwaCurrentUsd + lendingCurrentUsd;

    // Every pool token gets its market price; BTC/ETH are never valued at $1.
    // This is market movement of current holdings, not historical account P&L.
    let marketChangeReady = true;
    const prevOf = (usd: number, symbol: string) => {
      const quote = getPriceBySymbol(symbol);
      const previous = previousMarketValue(usd, quote?.change24h);
      if (usd > 0 && (!quote || quote.price <= 0 || previous === null)) marketChangeReady = false;
      return previous ?? 0;
    };
    const prevTokens = (symbol: string, amount: number) => {
      const usd = tokenUsd(symbol, amount, solPrice);
      if (amount > 0 && usd <= 0) marketChangeReady = false;
      return prevOf(usd, symbol);
    };
    const prevMarketUsd = prevOf(stakingCurrentUsd, "SOL") +
      liquidityPositions.reduce((sum, p) => sum +
        prevTokens(p.tokenASymbol, p.currentA + p.earningsA) +
        prevTokens(p.tokenBSymbol, p.currentB + p.earningsB), 0) +
      farmingPositions.reduce((sum, p) => sum +
        prevTokens(p.tokenASymbol, p.depositedA + p.earningsA) +
        prevTokens(p.tokenBSymbol, p.depositedB + p.earningsB), 0) +
      lendingPositions.reduce((sum, p) => sum + prevTokens(p.token, p.amount), 0) +
      rwaPositions.reduce((sum, p) => sum + prevOf(p.currentValueUsd,
        p.productKey === "gold" ? "PAXG" : "USDC"), 0);

    return {
      totalCurrentUsd,
      liquidityCurrentUsd,
      liquidityMarketUsd,

      farmingCurrentUsd,
      stakingCurrentUsd,
      rwaCurrentUsd,
      lendingCurrentUsd,
      dailyYieldUsd,
      prevTotalUsd: prevMarketUsd,
      marketChangeReady,
    };
  }, [liquidityPositions, stakingPositions, farmingPositions, rwaPositions, lendingPositions, solPrice, liquidity.pools, getPriceBySymbol]);

  return {
    isAuthenticated,
    walletAddress: address,
    brlRate: rate,
    solPrice,
    isReady,
    isDiscoveringLiquidity: liquidity.isDiscovering,
    jupiterEarnReadUnavailable: jupiter.loading || Boolean(jupiter.readError),
    kaminoJlpReadUnavailable: jlp.loading || Boolean(jlp.readError),
    liquidityPositions,
    stakingPositions,
    farmingPositions,
    rwaPositions,
    lendingPositions,
    summary,
  };
};
