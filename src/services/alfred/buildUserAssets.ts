/**
 * Fonte única de verdade do snapshot financeiro do Whaile.
 *
 * O mesmo objeto alimenta o Whaile do site (envio direto) e o Whaile do
 * WhatsApp (publicado em `alfred_snapshots` e lido pelo servidor). Enquanto os
 * dois canais consumirem ESTE builder, os números não podem divergir.
 */
import type { UserAssetsSnapshot } from "@/services/alfred/alfredService";
import { getLiveApyRates } from "@/hooks/useLiveApyRates";
import { JUPITER_EARN } from '@/services/solana/jupiterEarnRules';
import { calculatePortfolioPnl } from './portfolioPnl';
import { calculatePortfolioAnalytics } from './portfolioAnalytics';
import { analyticsHoldings } from './analyticsHoldings';
import { calculateExposure } from './readOnlyWealth';

export interface BuildUserAssetsInput {
  walletStatus: UserAssetsSnapshot["walletStatus"];
  solBalance: number;
  tokens: Array<{ mint: string; symbol?: string; amount: number; decimals: number }>;
  // Retorno de usePositionsSnapshot()
  // deno-lint-ignore no-explicit-any
  earn: any;
  cryptoPrices: Array<{ symbol: string; price: number }>;
  // deno-lint-ignore no-explicit-any
  lendingPositions: any[];
  // deno-lint-ignore no-explicit-any
  borrowSnap: any;
  /** Historical BRL cost for current units, only when independently known. */
  walletCostBrlByMint?: Record<string, number>;
}

const STAKING_APY: Record<string, number> = { classic: 6.8, premium: 7.5 };
const FARMING_APY = 0; // Whaile não tem Farming — mantido por compatibilidade do tipo
const LIQUIDITY_APY = 9;
// APY de lending: mesma fonte ao vivo da tela "Emprestar" (edge `apy-rates`),
// com fallback igual ao do cliente para não divergir dos cards.
let SUPPLY_APY: Record<string, number> = { USDC: 6.5, USDT: 6.5, SOL: 3.5 };
void getLiveApyRates()
  .then((r) => {
    SUPPLY_APY = { USDC: r.lending.usdc, USDT: r.lending.usdt, SOL: r.lending.sol };
  })
  .catch(() => {});
const BORROW_APY: Record<string, number> = { USDC: 11.3, USDT: 11.3, SOL: 6.1 };

export function buildAlfredUserAssets(input: BuildUserAssetsInput): UserAssetsSnapshot {
  const { walletStatus, solBalance, tokens, earn, cryptoPrices, lendingPositions, borrowSnap } = input;

  const isReady = walletStatus === "connected";
  const solPrice = earn.solPrice || 0;
  const brlRate = earn.brlRate || 0;

  const priceBySymbol = (sym: string): number => {
    const upper = String(sym || "").toUpperCase();
    if (upper === "SOL") return solPrice;
    if (upper === "USDC" || upper === "USDT") return 1;
    return cryptoPrices.find((p) => p.symbol.toUpperCase() === upper)?.price || 0;
  };
  const tokenUsd = (sym: string, amt: number) => amt * priceBySymbol(sym);

  const stakingEnriched = (earn.stakingPositions || []).map((p: any) => {
    // Fonte única de verdade: mesmos números dos cards de "Posições".
    const valueUsd = p.currentUsd || p.solEquivalent * solPrice;
    const earningsUsd = p.variationUsd ?? (p.earningsSol || 0) * solPrice;
    return {
      type: p.type,
      tokenBalance: p.tokenBalance,
      solEquivalent: p.solEquivalent,
      apy: p.apy ?? STAKING_APY[p.type] ?? 7,
      valueUsd,
      valueBrl: valueUsd * brlRate,
      principalSol: p.principalSol,
      earningsSol: p.earningsSol,
      investedUsd: p.investedUsd,
      investedBrl: p.investedBrl ?? p.investedUsd * brlRate,
      earningsUsd,
      earningsBrl: earningsUsd * brlRate,
      firstDepositAt: p.firstDepositAt,
      daysActive: p.daysActive,
    };
  });

  const farmingEnriched = (earn.farmingPositions || []).map((p: any) => {
    const valueUsd = tokenUsd(p.tokenASymbol, p.depositedA) + tokenUsd(p.tokenBSymbol, p.depositedB);
    return {
      pool: p.poolKey,
      tokenASymbol: p.tokenASymbol,
      tokenBSymbol: p.tokenBSymbol,
      amountA: p.depositedA,
      amountB: p.depositedB,
      apy: FARMING_APY,
      valueUsd,
      valueBrl: valueUsd * brlRate,
    };
  });

  const liquidityEnriched = (earn.liquidityPositions || []).map((p: any) => {
    // "Vale hoje" = tokens na pool + taxas acumuladas; rendimento = só taxas.
    const valueUsd =
      p.currentUsd ?? tokenUsd(p.tokenASymbol, p.currentA) + tokenUsd(p.tokenBSymbol, p.currentB);
    const earningsUsd =
      p.earningsUsd ?? tokenUsd(p.tokenASymbol, p.earningsA) + tokenUsd(p.tokenBSymbol, p.earningsB);
    return {
      pool: p.poolKey,
      tokenASymbol: p.tokenASymbol,
      tokenBSymbol: p.tokenBSymbol,
      amountA: p.currentA,
      amountB: p.currentB,
      depositedA: p.depositedA,
      depositedB: p.depositedB,
      feesA: p.earningsA,
      feesB: p.earningsB,
      earningsUsd,
      earningsBrl: earningsUsd * brlRate,
      investedBrl: p.investedBrl ?? undefined,
      firstDepositAt: p.firstDepositAt,
      apy: LIQUIDITY_APY,
      valueUsd,
      valueBrl: valueUsd * brlRate,
    };
  });

  const rwaEnriched = (earn.rwaPositions || []).map((r: any) => ({
    asset: r.asset,
    productKey: r.productKey,
    amountUsdc: r.balance,
    amountBrl: r.balance * brlRate,
    currentValueUsd: r.currentValueUsd,
    currentValueBrl: r.currentValueUsd * brlRate,
    apy: Number.isFinite(r.apy) ? r.apy : undefined,
    firstDepositAt: r.firstDepositAt,
    daysActive: r.productKey === JUPITER_EARN.key ? undefined : r.daysActive,
    yieldUsd: Number.isFinite(r.yieldUsd) ? r.yieldUsd : undefined,
    yieldBrl: Number.isFinite(r.yieldUsd) ? r.yieldUsd * brlRate : undefined,
  }));

  const lendingEnriched = [...(lendingPositions || []), ...(earn.lendingPositions || []).filter((p: any) => p.productKey === 'kamino-lending-usdc-jlp')]
    .filter((d: any) => d.amount > 0)
    .map((d: any) => {
      const valueUsd = tokenUsd(d.token, d.amount);
      // Sem principal conhecido não existe rendimento apurável: 0 em vez de
      // tratar o depósito inteiro como lucro.
      const earningsAmount = d.principalKnown === false ? 0 : d.earningsAmount || 0;
      const earningsUsd = tokenUsd(d.token, earningsAmount);
      return {
        productKey: d.productKey,
        obligation: d.obligation,
        token: d.token,
        amount: d.amount,
        valueUsd,
        valueBrl: valueUsd * brlRate,
        apy: d.productKey === 'kamino-lending-usdc-jlp' ? Number.isFinite(d.apy) ? d.apy : undefined : SUPPLY_APY[d.token],
        principal: d.productKey === 'kamino-lending-usdc-jlp' ? undefined : d.principal || 0,
        earningsAmount: d.productKey === 'kamino-lending-usdc-jlp' ? undefined : earningsAmount,
        earningsUsd: d.productKey === 'kamino-lending-usdc-jlp' ? undefined : earningsUsd,
        earningsBrl: d.productKey === 'kamino-lending-usdc-jlp' ? undefined : earningsUsd * brlRate,
      };
    });

  const borrowEnriched = (borrowSnap?.borrows || [])
    .filter((b: any) => b.amount > 0)
    .map((b: any) => {
      const valueUsd = tokenUsd(b.token, b.amount);
      return {
        token: b.token,
        amount: b.amount,
        valueUsd,
        valueBrl: valueUsd * brlRate,
        apy: BORROW_APY[b.token],
      };
    });

  const walletUsd = isReady
    ? solBalance * solPrice + tokens.filter(t => t.mint !== JUPITER_EARN.receipt).reduce((s, t) => s + tokenUsd(t.symbol || "", t.amount), 0)
    : 0;
  const positionsUsd = earn.summary?.totalCurrentUsd || 0;

  const snapshot: UserAssetsSnapshot = {
    portfolioPnl: isReady ? calculatePortfolioPnl([
      ...(solBalance > 0 ? [{ id: 'native:SOL', symbol: 'SOL', currentBrl: brlRate > 0 && solPrice > 0 ? solBalance * solPrice * brlRate : null, costBrl: input.walletCostBrlByMint?.SOL }] : []),
      ...tokens.filter(t => t.amount > 0 && t.mint !== JUPITER_EARN.receipt).map(t => ({ id: t.mint, symbol: t.symbol || t.mint, currentBrl: brlRate > 0 && priceBySymbol(t.symbol || '') > 0 ? tokenUsd(t.symbol || '', t.amount) * brlRate : null, costBrl: input.walletCostBrlByMint?.[t.mint] })),
      ...stakingEnriched.map((p: any, i: number) => ({ id: `staking:${i}`, symbol: p.type, currentBrl: brlRate > 0 ? p.valueBrl : null, costBrl: earn.stakingPositions[i]?.investedBrl })),
      ...liquidityEnriched.map((p: any) => ({ id: `liquidity:${p.pool}`, symbol: p.pool, currentBrl: brlRate > 0 ? p.valueBrl : null, costBrl: p.investedBrl })),
      ...rwaEnriched.map((p: any, i: number) => ({ id: `rwa:${i}`, symbol: p.asset, currentBrl: brlRate > 0 ? p.currentValueBrl : null, costBrl: null })),
      ...lendingEnriched.map((p: any, i: number) => ({ id: `lending:${i}`, symbol: p.token, currentBrl: brlRate > 0 ? p.valueBrl : null, costBrl: null })),
      ...farmingEnriched.map((p: any, i: number) => ({ id: `farming:${i}`, symbol: p.pool, currentBrl: brlRate > 0 ? p.valueBrl : null, costBrl: null })),
    ]) : undefined,
    walletStatus,
    solBalance: isReady ? solBalance : 0,
    tokens: isReady
      ? tokens.filter(t => t.mint !== JUPITER_EARN.receipt).map((t) => ({ mint: t.mint, symbol: t.symbol, amount: t.amount, decimals: t.decimals }))
      : [],
    positions: {
      jupiterEarnReadUnavailable: Boolean(earn.jupiterEarnReadUnavailable),
      kaminoJlpReadUnavailable: Boolean(earn.kaminoJlpReadUnavailable),
      staking: stakingEnriched,
      farming: farmingEnriched,
      liquidity: liquidityEnriched,
      rwa: rwaEnriched,
      lending: lendingEnriched,
      borrow: borrowEnriched,
      borrowSummary: borrowSnap
        ? {
            collateralValueUsd: borrowSnap.collateralValueUsd,
            borrowedValueUsd: borrowSnap.borrowedValueUsd,
            healthFactor: borrowSnap.healthFactor,
            liquidationRisk: borrowSnap.liquidationRisk,
          }
        : undefined,
    },
    portfolioTotals: {
      walletUsd,
      walletBrl: walletUsd * brlRate,
      positionsUsd,
      positionsBrl: positionsUsd * brlRate,
      totalUsd: walletUsd + positionsUsd,
      totalBrl: (walletUsd + positionsUsd) * brlRate,
    },
  };
  if (isReady) {
    const holdings = analyticsHoldings(snapshot, priceBySymbol);
    const coverage = earn.isReady !== false && !snapshot.positions?.jupiterEarnReadUnavailable && !snapshot.positions?.kaminoJlpReadUnavailable;
    snapshot.portfolioAnalytics = calculatePortfolioAnalytics(holdings, brlRate, coverage);
    snapshot.portfolioExposure = calculateExposure(holdings, brlRate, coverage);
  }
  return snapshot;
}
