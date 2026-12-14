import { useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Wallet, Coins, Droplets, Sprout, Landmark, RefreshCw, TrendingUp, Info, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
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

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useSolanaStaking } from "@/hooks/useSolanaStaking";
import { OutOfRangeNotice } from "@/components/liquidity/OutOfRangeNotice";
import { useMeteoraLiquidity } from "@/hooks/useMeteoraLiquidity";
import { useMeteoraFarming } from "@/hooks/useMeteoraFarming";
import { useKaminoUsdc } from "@/hooks/rwa/useKaminoUsdc";
import { useOndoUsdyDR } from "@/hooks/rwa/useOndoUsdyDR";
import { useMapleSyrup } from "@/hooks/rwa/useMapleSyrup";
import { useProtectedRwa } from "@/hooks/rwa/useProtectedRwa";
import { usePaxgGold } from "@/hooks/rwa/usePaxgGold";
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useLiveApyRates } from "@/hooks/useLiveApyRates";
import { useSolUsdPrice } from "@/hooks/positions/useSolUsdPrice";
import { useSolanaSign } from "@/hooks/useSolanaSign";
import { LiquidityWithdrawDialog } from "./LiquidityWithdrawDialog";
import { FarmingZapInDialog } from "./FarmingZapInDialog";
import { Badge } from "@/components/ui/badge";
import type { LiquidityPoolKey } from "@/services/solana/meteoraLiquidity";
import type { FarmingPoolInfo } from "@/services/solana/meteoraFarming";
import { VersionedTransaction } from "@solana/web3.js";
import { useCallback } from "react";
import { getOrSetFirstSeen, clearFirstSeen, getStickyDate } from "@/utils/positionFirstSeen";
import { resolveInvestedBrl, clearInvestedBrl } from "@/utils/investedBasis";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage, intlLocale } from "@/lib/i18n/messages";
import { DEFAULT_LOCALE, readStoredLocale, type AppLocale } from "@/lib/i18n/locale";

const activeNumberLocale = () => intlLocale((readStoredLocale() || DEFAULT_LOCALE) as AppLocale);

// Fallback só usado se as taxas ao vivo ainda não chegaram.
const fmtApy = (n: number) => n.toLocaleString(activeNumberLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 2 });

interface Props {
  onNavigateTab: (tab: string) => void;
}

const fmt = (n: number, d = 4) =>
  n.toLocaleString(activeNumberLocale(), { minimumFractionDigits: Math.min(2, d), maximumFractionDigits: d });

const fmtMoney = (usd: number, brl: number | null) =>
  brl ? `R$ ${(usd * brl).toLocaleString(activeNumberLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
      : `$ ${usd.toLocaleString(activeNumberLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Valor já em reais (congelado no aporte) — não passa pelo câmbio de hoje. */
const fmtBrl = (brlValue: number) =>
  `R$ ${brlValue.toLocaleString(activeNumberLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * "Investido" congelado: usa o valor em reais gravado na data do aporte quando
 * existe; senão converte o principal em USD pelo câmbio atual (linhas antigas).
 */
const fmtInvested = (usd: number, brl: number | null, frozenBrl?: number | null) =>
  frozenBrl && frozenBrl > 0 ? fmtBrl(frozenBrl) : fmtMoney(usd, brl);


const fmtYieldMoney = (usd: number, brl: number | null, allowSign = false) => {
  const value = brl ? usd * brl : usd;
  const abs = Math.abs(value);
  const decimals = abs > 0 && abs < 0.01 ? 4 : 2;
  const prefix = brl ? "R$" : "$";
  const sign = allowSign && value < 0 ? "-" : "";
  return `${sign}${prefix} ${abs.toLocaleString(activeNumberLocale(), { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
};

const fmtDateTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString(activeNumberLocale(), {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const daysSince = (iso: string | null) =>
  iso ? Math.max(0, (Date.now() - new Date(iso).getTime()) / 86400000) : 0;

// Rendimento REAL (on-chain) — o que o usuário resgataria agora.
// Pode ser negativo (ex: ouro caiu). Sem projeção linear.
const fmtRealYield = (usd: number, brl: number | null) => {
  const value = brl ? usd * brl : usd;
  const prefix = value >= 0 ? "+" : "";
  return `${prefix}${fmtYieldMoney(usd, brl, true)}`;
};

const fmtPct = (current: number, invested: number) => {
  if (!invested) return null;
  const pct = ((current - invested) / invested) * 100;
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toLocaleString(activeNumberLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
};

const tokenUsd = (sym: string, amt: number, solPrice: number | null) =>
  sym === "SOL" ? amt * (solPrice ?? 0) : amt;

export const Posicoes = ({ onNavigateTab }: Props) => {
  const { t } = useLanguage();
  const wallet = useUnifiedWallet();
  const { isAuthenticated, address, login, signTransaction } = wallet;
  const isWalletReady = !!address && typeof signTransaction === 'function';
  const liveApy = useLiveApyRates();
  const { rate: brlRate } = useUsdBrlRate();
  const solPrice = useSolUsdPrice();
  const { signVersionedTx } = useSolanaSign();

  const signForStaking = useCallback(
    async (tx: VersionedTransaction) => signVersionedTx(tx, address ?? undefined),
    [signVersionedTx, address],
  );
  // Privy sign-only: o site envia e confirma via RPC HTTP (evita o falso erro do modal do Privy).
  const staking = useSolanaStaking(address, signForStaking, null);
  const liquidity = useMeteoraLiquidity();
  const farming = useMeteoraFarming();
  const kamino = useKaminoUsdc();
  const ondoDR = useOndoUsdyDR();
  const maple = useMapleSyrup();
  const protectedInv = useProtectedRwa();
  const gold = usePaxgGold();
  const { getPriceBySymbol } = useCryptoPrices();
  const valuesReady =
    solPrice !== null &&
    brlRate !== null &&
    !staking.isLoading &&
    !liquidity.isDiscovering &&
    ondoDR.isReady !== false &&
    kamino.isReady !== false &&
    maple.isReady !== false &&
    protectedInv.isReady !== false &&
    gold.isReady !== false;

  const [withdrawTarget, setWithdrawTarget] = useState<{
    poolKey: string; tokenASymbol: string; tokenBSymbol: string;
    currentA: number; currentB: number; earningsA: number; earningsB: number;
  } | null>(null);
  const [addMoreFarmingPool, setAddMoreFarmingPool] = useState<FarmingPoolInfo | null>(null);

  if (!isAuthenticated) {
    return (
      <Card className="p-8 text-center space-y-4">
        <Wallet className="h-12 w-12 mx-auto text-muted-foreground" />
        <h2 className="text-xl font-bold">{t("positions.connectTitle")}</h2>
        <Button onClick={login} size="lg">{t("common.connectWallet")}</Button>
      </Card>
    );
  }

  // Liquidity items: sync com upstream + fallback apenas durante isDiscovering.
  // Antes, o ref era "additive only" e nunca esquecia uma chave — fazendo posições
  // resgatadas reaparecerem. Agora, quando upstream perde uma chave (e não estamos
  // descobrindo), o ref também perde.
  const onChainPositionsRef = useRef<typeof liquidity.onChainPositions>({});
  const userDepositsRef = useRef<typeof liquidity.userDeposits>([]);

  const hasValue = (pos: any) =>
    pos && ((pos.totalTokenA ?? 0) > 0 || (pos.totalTokenB ?? 0) > 0 || (pos.feeA ?? 0) > 0 || (pos.feeB ?? 0) > 0);

  // Atualiza o ref quando há dados válidos, mas TAMBÉM remove chaves
  // que desapareceram do upstream (quando não estamos descobrindo, é a verdade).
  if (Object.values(liquidity.onChainPositions).some(hasValue)) {
    onChainPositionsRef.current = { ...onChainPositionsRef.current, ...liquidity.onChainPositions };
  }
  if (!liquidity.isDiscovering) {
    // Drop ref entries that upstream now reports as null/zero/missing.
    for (const key of Object.keys(onChainPositionsRef.current)) {
      const upstream = liquidity.onChainPositions[key];
      if (upstream === null || upstream === undefined || !hasValue(upstream)) {
        delete onChainPositionsRef.current[key];
      }
    }
  }
  if (liquidity.userDeposits.length > 0) {
    userDepositsRef.current = liquidity.userDeposits;
  } else if (!liquidity.isDiscovering) {
    userDepositsRef.current = [];
  }

  // Fonte efetiva: state se tiver dados; senão, ref como fallback.
  const effectiveOnChain =
    Object.values(liquidity.onChainPositions).some(hasValue)
      ? liquidity.onChainPositions
      : onChainPositionsRef.current;
  const effectiveDeposits =
    liquidity.userDeposits.length > 0 ? liquidity.userDeposits : userDepositsRef.current;

  const liquidityItems = useMemo(() => {
    const seen = new Set<string>();
    const items: Array<{
      poolKey: string; tokenASymbol: string; tokenBSymbol: string;
      currentA: number; currentB: number; earningsA: number; earningsB: number;
      depositedA: number; depositedB: number; firstDepositAt: string | null;
      investedBrl: number; outOfRange?: boolean;
    }> = [];

    // FONTE PRIMÁRIA: onChainPositions (com fallback de ref)
    for (const [poolKey, pos] of Object.entries(effectiveOnChain)) {
      if (!pos) continue;
      // Se o usuário acabou de resgatar este pool, ignorar mesmo se ainda aparece on-chain.
      if (liquidity.isRecentlyWithdrawn?.(poolKey)) {
        delete onChainPositionsRef.current[poolKey];
        continue;
      }
      const has =
        (pos.totalTokenA ?? 0) > 0 ||
        (pos.totalTokenB ?? 0) > 0 ||
        (pos.feeA ?? 0) > 0 ||
        (pos.feeB ?? 0) > 0;
      if (!has) continue;
      const poolInfo = liquidity.pools.find((p) => p.key === poolKey);
      const dep = effectiveDeposits.find((d) => d.pool === poolKey);
      seen.add(poolKey);
      const depA = dep?.totalA ?? pos.totalTokenA;
      const depB = dep?.totalB ?? pos.totalTokenB;
      items.push({
        poolKey,
        tokenASymbol: poolInfo?.tokenA.symbol ?? poolKey.split("/")[0],
        tokenBSymbol: poolInfo?.tokenB.symbol ?? poolKey.split("/")[1],
        currentA: pos.totalTokenA,
        currentB: pos.totalTokenB,
        depositedA: depA,
        depositedB: depB,
        investedBrl: dep?.investedBrl ?? 0,
        firstDepositAt: dep?.createdAt ?? null,
        // Rendimento = somente fees reais do SDK (não confundir com variação de preço)
        earningsA: pos.feeA ?? 0,
        earningsB: pos.feeB ?? 0,
        outOfRange: !!(pos as any).outOfRange,
      });
    }

    // FONTE SECUNDÁRIA: deposits do Supabase sem contraparte on-chain
    for (const dep of effectiveDeposits) {
      if (seen.has(dep.pool)) continue;
      if (liquidity.isRecentlyWithdrawn?.(dep.pool)) {
        userDepositsRef.current = userDepositsRef.current.filter(d => d.pool !== dep.pool);
        continue;
      }
      if (dep.totalA <= 0 && dep.totalB <= 0) continue;
      const poolInfo = liquidity.pools.find((p) => p.key === dep.pool);
      items.push({
        poolKey: dep.pool,
        tokenASymbol: poolInfo?.tokenA.symbol ?? dep.pool.split("/")[0],
        tokenBSymbol: poolInfo?.tokenB.symbol ?? dep.pool.split("/")[1],
        currentA: dep.totalA,
        currentB: dep.totalB,
        depositedA: dep.totalA,
        depositedB: dep.totalB,
        investedBrl: dep.investedBrl ?? 0,
        firstDepositAt: dep.createdAt ?? null,
        earningsA: 0,
        earningsB: 0,
      });
    }

    console.log("[DEBUG render] onChainPositions(state):", liquidity.onChainPositions);
    console.log("[DEBUG render] effectiveOnChain:", effectiveOnChain);
    console.log("[DEBUG Posicoes] liquidityItems:", items.length, items);
    return items;
  }, [effectiveDeposits, effectiveOnChain, liquidity.pools, liquidity.onChainPositions, liquidity.isRecentlyWithdrawn]);

  // Staking items
  // Mostrar card sempre que houver QUALQUER saldo do token na carteira (on-chain é a verdade).
  // Threshold mínimo (1e-7) só para evitar dust de arredondamento de RPC.
  const STAKING_DUST = 1e-7;
  const stakingItems: Array<{ type: "classic" | "premium"; title: string; tokenBalance: number; solEquiv: number }> = [];
  if (staking.classicBalance > STAKING_DUST || staking.classicSolEquivalent > STAKING_DUST) {
    stakingItems.push({ type: "classic", title: "BlazeStake SOL", tokenBalance: staking.classicBalance, solEquiv: staking.classicSolEquivalent });
  }
  if (staking.premiumBalance > STAKING_DUST || staking.premiumSolEquivalent > STAKING_DUST) {
    stakingItems.push({ type: "premium", title: "Jito Staked SOL", tokenBalance: staking.premiumBalance, solEquiv: staking.premiumSolEquivalent });
  }

  // Farming items
  const farmingItems = [...new Set(farming.userDeposits.filter(d => !d.pool.startsWith("liq-") && d.autoCompound === true).map(d => d.pool))]
    .map(poolKey => {
      const agg = farming.getPoolDeposit(poolKey);
      if (!agg || (agg.totalA <= 0 && agg.totalB <= 0)) return null;
      const [a, b] = poolKey.split("/");
      const firstDepositAt = farming.userDeposits
        .filter(d => d.pool === poolKey)
        .sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime())[0]?.createdAt ?? null;
      return { poolKey, tokenASymbol: a, tokenBSymbol: b, depositedA: agg.totalA, depositedB: agg.totalB, firstDepositAt };
    })
    .filter(Boolean) as Array<{ poolKey: string; tokenASymbol: string; tokenBSymbol: string; depositedA: number; depositedB: number; firstDepositAt: string | null }>;

  // Totals
  const stakingUsd = stakingItems.reduce((s, i) => s + i.solEquiv * (solPrice ?? 0), 0);
  // Liquidez = tokens na pool + taxas acumuladas (ambos saem no resgate).
  const liquidityUsd = liquidityItems.reduce((s, i) =>
    s + tokenUsd(i.tokenASymbol, i.currentA, solPrice) + tokenUsd(i.tokenBSymbol, i.currentB, solPrice)
      + tokenUsd(i.tokenASymbol, i.earningsA, solPrice) + tokenUsd(i.tokenBSymbol, i.earningsB, solPrice), 0);

  const farmingUsd = farmingItems.reduce((s, i) => {
    const earnings = farming.poolEarnings?.[i.poolKey];
    return s
      + tokenUsd(i.tokenASymbol, i.depositedA + (earnings?.tokenA ?? 0), solPrice)
      + tokenUsd(i.tokenBSymbol, i.depositedB + (earnings?.tokenB ?? 0), solPrice);
  }, 0);
  const rwaMarket = (h: { balance: number; currentValueUsd?: number }) =>
    h.currentValueUsd && h.currentValueUsd > 0 ? h.currentValueUsd : h.balance;
  const rwaUsd =
    rwaMarket(ondoDR) + rwaMarket(kamino) + rwaMarket(maple) + rwaMarket(protectedInv) + rwaMarket(gold);
  const totalUsd = stakingUsd + liquidityUsd + farmingUsd + rwaUsd;

  const refreshAll = () => {
    staking.refreshBalances();
    liquidity.refreshData();
    farming.refreshData();
    ondoDR.refresh();
    kamino.refresh();
    maple.refresh();
    protectedInv.refresh();
    gold.refresh();
  };

  return (
    <div className="space-y-6">
      {/* Total */}
      <Card className="p-5 space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">{t("positions.generalSummary")}</h3>
            </div>
            <p className="text-xs text-muted-foreground">{t("positions.sumActive")}</p>
          </div>
          <Button variant="outline" size="sm" onClick={refreshAll}>
            <RefreshCw className="h-4 w-4 mr-2" /> {t("common.refresh")}
          </Button>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{t("home.totalInvested")}</p>
            {valuesReady ? (
              <p className="text-2xl font-bold">{fmtMoney(totalUsd, brlRate)}</p>
            ) : (
              <Skeleton className="h-8 w-40 mt-1" />
            )}
        </div>
      </Card>

      {/* Staking */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Coins className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">{t("earn.myStakingYield")}</h3>
        </div>
        {staking.isLoading && stakingItems.length === 0 ? (
          <Skeleton className="h-24 w-full" />
        ) : stakingItems.length === 0 ? (
          <Card className="p-4 text-sm text-muted-foreground text-center">{t("earn.emptyStaking")}</Card>
        ) : (
          stakingItems.map(item => {
            const usd = item.solEquiv * (solPrice ?? 0);
            const earningsSol = item.type === "classic"
              ? (staking.classicEarnings ?? 0)
              : (staking.premiumEarnings ?? 0);
            // Fallback linear: enquanto o delta on-chain (bSOL/JitoSOL vs SOL) é
            // pequeno demais para exibir, estimamos pelo APY nominal x tempo.
            const dbDate = item.type === "classic"
              ? (staking.classicFirstDepositAt ?? null)
              : (staking.premiumFirstDepositAt ?? null);
            const firstSeen = getOrSetFirstSeen(address, `staking:${item.type}`, item.solEquiv > 0);
            const baseDate = getStickyDate(address, `staking:${item.type}`, dbDate) || firstSeen;
            const days = daysSince(baseDate);
            const apy = item.type === "classic" ? liveApy.staking.bsol : liveApy.staking.jitosol;
            // Rendimento REAL on-chain apenas: (LST × taxa atual do protocolo) − principal.
            // É literalmente o que o unstake devolveria acima do depósito original.
            const principalSol = item.type === "classic"
              ? (staking.classicPrincipalSol ?? 0)
              : (staking.premiumPrincipalSol ?? 0);
            const investedUsdRaw = principalSol * (solPrice ?? 0);
            // Valor em reais congelado: banco (histórico) ou base local travada
            // na primeira vez que vimos a posição. Nunca recalculado ao vivo.
            const investedFrozenBrl = resolveInvestedBrl(
              address,
              `staking:${item.type}`,
              item.type === "classic"
                ? (staking as any).classicInvestedBrl ?? null
                : (staking as any).premiumInvestedBrl ?? null,
              brlRate && investedUsdRaw > 0 ? investedUsdRaw * brlRate : null,
            );
            // Base efetiva em USD coerente com o "Investido" exibido.
            const investedUsd =
              investedFrozenBrl && brlRate ? investedFrozenBrl / brlRate : investedUsdRaw;
            // Variação real com sinal: valor de mercado atual − investido.
            const earnUsd = investedUsd > 0 ? usd - investedUsd : earningsSol * (solPrice ?? 0);
            const hasEarnings = Math.abs(earnUsd) > 0.0001;
            const yieldColor = earnUsd > 0 ? 'text-success' : earnUsd < 0 ? 'text-destructive' : 'text-muted-foreground';
            const pctLabel = investedUsd > 0 ? fmtPct(usd, investedUsd) : null;

            return (
              <Card key={item.type} className="p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{fmt(item.tokenBalance)} {item.type === "classic" ? "bSOL" : "JitoSOL"} • ~{fmt(item.solEquiv)} SOL</p>
                    <p className="text-xs text-muted-foreground">{t("positions.since")} {fmtDateTime(baseDate)} • {fmtApy(apy)}% {t("common.perYear")}</p>
                    {investedUsd > 0 && (
                      <p className="text-xs text-muted-foreground">{t("positions.investedPrefix")} {fmtInvested(investedUsd, brlRate, investedFrozenBrl)}</p>
                    )}
                    <p className={`text-xs ${yieldColor}`}>
                      {t("positions.worthToday")} {fmtMoney(usd, brlRate)} ({fmtRealYield(earnUsd, brlRate)}
                      {pctLabel ? ` · ${pctLabel}` : ''})
                    </p>
                    {earnUsd <= 0 && (
                      <p className="text-[11px] text-muted-foreground mt-0.5">{t("positions.entryCostNote")}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold">{fmtMoney(usd, brlRate)}</p>
                    {hasEarnings && <p className={`text-xs ${yieldColor}`}>{fmtRealYield(earnUsd, brlRate)}</p>}
                  </div>
                </div>
                <Button
                  size="sm" variant="destructive" className="w-full"
                  disabled={staking.isWithdrawing}
                  onClick={async () => {
                    await staking.withdraw(item.type, item.solEquiv, item.tokenBalance, true);
                    clearFirstSeen(address, `staking:${item.type}`);
                    clearInvestedBrl(address, `staking:${item.type}`);

                  }}
                >
                  {t("common.redeemAll")}
                </Button>
              </Card>
            );
          })
        )}
      </section>

      {/* Liquidez (Liquidez clássica + Cofres Automáticos unificados) */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Droplets className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">{t("earn.myLiquidity")}</h3>
        </div>



        {(liquidityItems.length > 0 || farmingItems.length > 0) ? (
          <>
            {/* Liquidez clássica (sem auto-compound) */}
            {liquidityItems.map(item => {
              const poolUsd = tokenUsd(item.tokenASymbol, item.currentA, solPrice) + tokenUsd(item.tokenBSymbol, item.currentB, solPrice);
              const earnUsdReal = tokenUsd(item.tokenASymbol, item.earningsA, solPrice) + tokenUsd(item.tokenBSymbol, item.earningsB, solPrice);
              // "Vale hoje" = tokens na pool + taxas acumuladas ainda não coletadas.
              // As taxas também saem no resgate, então fazem parte do valor da posição.
              const usd = poolUsd + earnUsdReal;
              const poolInfo = liquidity.pools.find(p => p.key === item.poolKey);
              const poolApy = (poolInfo as any)?.apy ?? 0;
              const firstSeen = getOrSetFirstSeen(address, `liq:${item.poolKey}`, usd > 0);
              const baseDate = getStickyDate(address, `liq:${item.poolKey}`, item.firstDepositAt) || firstSeen;
              const days = daysSince(baseDate);
              const earnUsd = earnUsdReal;
              const hasEarnings = earnUsd > 0;
              const investedBrl = resolveInvestedBrl(
                address,
                `liq:${item.poolKey}`,
                item.investedBrl > 0 ? item.investedBrl : null,
                brlRate && poolUsd > 0 ? poolUsd * brlRate : null,
              );
              const pctLabel =
                investedBrl && brlRate ? fmtPct(usd * brlRate, investedBrl) : null;
              const balanceDiffers =
                Math.abs(item.currentA - item.depositedA) > 1e-6 ||
                Math.abs(item.currentB - item.depositedB) > 1e-6;
              return (
                <Card key={`liq-${item.poolKey}`} className="p-4 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <p className="font-medium">{fillMessage(t("positions.poolPair"), item.poolKey)}</p>
                      <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
                        <span>
                          {t("positions.currentBalanceLabel")} {fmt(item.currentA)} {item.tokenASymbol} + {fmt(item.currentB, 2)} {item.tokenBSymbol}
                        </span>
                        {balanceDiffers && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Info className="h-3 w-3 text-muted-foreground cursor-help shrink-0" />
                              </TooltipTrigger>
                              <TooltipContent className="max-w-[260px] text-xs">
                                {fillMessage(t("positions.balanceMayDiffer"), fmt(item.depositedA), item.tokenASymbol, fmt(item.depositedB, 2), item.tokenBSymbol)}
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </p>
                      {investedBrl && investedBrl > 0 && (
                        <p className="text-xs text-muted-foreground">
                          {t("positions.investedPrefix")} {fmtBrl(investedBrl)}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">{t("positions.since")} {fmtDateTime(baseDate)} • {poolApy > 0 ? `${fmt(poolApy, 2)}% ${t("common.perYear")}` : t("earn.variableYield")}</p>
                      <p className={`text-xs ${hasEarnings ? 'text-success' : 'text-muted-foreground'}`}>
                        {t("positions.worthToday")} {fmtMoney(usd, brlRate)} ({fmtRealYield(earnUsd, brlRate)}
                        {pctLabel ? ` · ${pctLabel}` : ''})
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-semibold">{fmtMoney(usd, brlRate)}</p>
                      {hasEarnings && (
                        <p className="text-xs text-success">{fmtRealYield(earnUsd, brlRate)}</p>
                      )}
                    </div>
                  </div>

                  {item.outOfRange && <OutOfRangeNotice pair={item.poolKey} />}

                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => onNavigateTab("liquidity")}>
                      {t("positions.addMore")}
                    </Button>
                    <Button
                      size="sm" variant="destructive" className="flex-1"
                      disabled={!isWalletReady || liquidity.isWithdrawing}
                      onClick={() => setWithdrawTarget(item)}
                    >
                      {!isWalletReady ? t("common.waitingWallet") : liquidity.isWithdrawing ? t("earn.redeeming") : t("common.redeemAll")}
                    </Button>
                  </div>
                </Card>
              );
            })}

            {/* Cofres com auto-compound */}
            {farmingItems.map(item => {
              const earn = farming.poolEarnings?.[item.poolKey];
              const earnA = earn?.tokenA ?? 0;
              const earnB = earn?.tokenB ?? 0;
              const usd = tokenUsd(item.tokenASymbol, item.depositedA + earnA, solPrice) + tokenUsd(item.tokenBSymbol, item.depositedB + earnB, solPrice);
              const poolInfo = farming.pools.find(p => p.key === item.poolKey);
              const poolApy = (poolInfo as any)?.apy ?? 0;
              const firstSeen = getOrSetFirstSeen(address, `farm:${item.poolKey}`, usd > 0);
              const baseDate = getStickyDate(address, `farm:${item.poolKey}`, item.firstDepositAt) || firstSeen;
              const days = daysSince(baseDate);
              const realEarnUsd = tokenUsd(item.tokenASymbol, earnA, solPrice) + tokenUsd(item.tokenBSymbol, earnB, solPrice);
              const earnUsd = realEarnUsd;
              const hasEarnings = earnUsd > 0;
              const busy = farming.isWithdrawing || farming.isClaiming;

              return (
                <Card key={`farm-${item.poolKey}`} className="p-4 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium">{fillMessage(t("positions.poolPair"), item.poolKey)}</p>
                        <Badge variant="secondary" className="text-[10px]">
                          <Sprout className="h-2.5 w-2.5 mr-0.5" />
                          {t("positions.autoReinvest")}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {fmt(item.depositedA)} {item.tokenASymbol} + {fmt(item.depositedB, 2)} {item.tokenBSymbol}
                      </p>
                      <p className="text-xs text-muted-foreground">{t("positions.since")} {fmtDateTime(baseDate)} • {fmt(poolApy, 2)}% {t("common.perYear")}</p>
                      <p className={`text-xs ${hasEarnings ? 'text-success' : 'text-muted-foreground'}`}>
                        {t("positions.yieldSoFar")} {fmtRealYield(earnUsd, brlRate)}
                      </p>
                    </div>
                    <div className="text-right shrink-0 flex items-start gap-1">
                      <div>
                        <p className="font-semibold">{fmtMoney(usd, brlRate)}</p>
                        {hasEarnings && (
                          <p className="text-xs text-success">{fmtRealYield(earnUsd, brlRate)}</p>
                        )}
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                            title={t("positions.removeCardTitle")}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>{t("positions.removeCardConfirm")}</AlertDialogTitle>
                            <AlertDialogDescription>
                              {t("positions.removeCardBody")}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={async () => {
                                if (!address) return;
                                const { error } = await supabase
                                  .from('farming_deposits')
                                  .delete()
                                  .eq('wallet_address', address)
                                  .eq('pool', item.poolKey);
                                if (error) {
                                  toast.error(t('positions.removeCardError'));
                                } else {
                                  toast.success(t('positions.cardRemoved'));
                                  farming.refreshData();
                                }
                              }}
                            >
                              {t("positions.remove")}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      size="sm" variant="outline"
                      disabled={!isWalletReady || busy || !poolInfo}
                      onClick={() => poolInfo && setAddMoreFarmingPool(poolInfo)}
                    >
                      {t("positions.addMore")}
                    </Button>
                    <Button
                      size="sm" variant="outline"
                      disabled={!isWalletReady || busy || !hasEarnings}
                      title={!hasEarnings ? t('positions.autoCompoundTip') : t('positions.claimYieldTip')}

                      onClick={async () => {
                        const ok = await farming.claimOnly(item.poolKey as any);
                        if (ok) refreshAll();
                      }}
                    >
                      {farming.isClaiming ? t("earn.claimingYield") : t("earn.claimYield")}
                    </Button>
                    <Button
                      size="sm" variant="destructive"
                      disabled={!isWalletReady || busy}
                      onClick={async () => {
                        const ok = await farming.withdraw(item.poolKey as any);
                        if (ok) {
                          clearFirstSeen(address, `farm:${item.poolKey}`);
                          refreshAll();
                        }
                      }}
                    >
                      {farming.isWithdrawing ? t("earn.redeeming") : t("common.redeemAll")}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </>
        ) : (liquidity.isDiscovering || liquidity.isLoading) ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <Card className="p-4 text-sm text-muted-foreground text-center">{t("earn.emptyLiquidity")}</Card>
        )}
      </section>

      {/* RWA, Minha Renda Real (sempre visível, igual às outras seções) */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Landmark className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">{t("earn.myRealYield")}</h3>
        </div>
        {(() => {
          const rwaList = ([
            { key: 'ondo-dr', name: t('rwa.dollarYieldTitle'), hook: ondoDR },
            { key: 'maple',  name: t('rwa.maplePosName'), hook: maple },
            { key: 'gold', name: t('rwa.goldTitle'), hook: gold },
            { key: 'protected', name: t('confirm.protectedTitle'), hook: protectedInv },
            // Legacy: só aparece se ainda houver saldo residual em Kamino USDC (produto descontinuado)
            ...(kamino.balance > 0 ? [{ key: 'kamino', name: t('rwa.kaminoLegacyName'), hook: kamino }] as const : []),
          ] as const).filter(p => p.hook.balance > 0);
          const anyLoading =
            ondoDR.status === 'loading' || maple.status === 'loading' || protectedInv.status === 'loading' || gold.status === 'loading';
          if (rwaList.length === 0) {
            return anyLoading
              ? <Skeleton className="h-24 w-full" />
              : <Card className="p-4 text-sm text-muted-foreground text-center">{t("earn.emptyRwa")}</Card>;
          }
          return rwaList.map(({ key, name, hook }) => {
            // Data-base: se o hook não tem `firstDepositAt` (linhas antigas sem
            // created_at ou saldo detectado só via RPC), usamos o momento em que
            // vimos essa posição pela primeira vez localmente. Isso garante que
            // "0.0 dias" pare de mascarar rendimento pequeno mas real.
            const firstSeen = getOrSetFirstSeen(address, `rwa:${key}`, hook.balance > 0);
            const baseDate = getStickyDate(address, `rwa:${key}`, hook.firstDepositAt) || firstSeen;
            const days = daysSince(baseDate);
            // Rendimento REAL on-chain apenas — o que sai no resgate.
            // Ouro pode ser negativo (variação de mercado).
            const investedUsdRaw = hook.balance;
            // Valor de MERCADO — mesmo cálculo usado em Minha Carteira.
            const totalUsd = hook.currentValueUsd && hook.currentValueUsd > 0 ? hook.currentValueUsd : investedUsdRaw;
            // "Investido" congelado: banco quando existe, senão base local travada.
            const investedFrozenBrl = resolveInvestedBrl(
              address,
              `rwa:${key}`,
              (hook as any).investedBrl ?? null,
              brlRate && investedUsdRaw > 0 ? investedUsdRaw * brlRate : null,
            );
            const investedUsd =
              investedFrozenBrl && brlRate ? investedFrozenBrl / brlRate : investedUsdRaw;
            // Variação REAL com sinal (pode ser negativa logo após o depósito).
            const yieldUsd = hook.variationUsd ?? (totalUsd - investedUsd);
            const hasEarnings = Math.abs(yieldUsd) > 0.0001;
            const isGold = key === 'gold';
            const yieldColor = yieldUsd > 0 ? 'text-success' : yieldUsd < 0 ? 'text-destructive' : 'text-muted-foreground';
            const pctLabel = fmtPct(totalUsd, investedUsd);
            const busy = hook.status === 'withdrawing' || hook.status === 'depositing' || hook.status === 'loading';
            return (
              <Card key={key} className="p-4 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <p className="font-medium">{name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("positions.investedPrefix")} {fmtInvested(investedUsd, brlRate, investedFrozenBrl)} • {isGold ? t('rwa.tracksGold') : `${fmtApy(hook.apy)}% ${t("common.perYear")}`}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {t("positions.since")} {fmtDateTime(baseDate)}{hook.approximateDate ? ` ${t("positions.approxDate")}` : ''}
                    </p>
                    <p className={`text-xs ${yieldColor}`}>
                      {t("positions.worthToday")} {fmtMoney(totalUsd, brlRate)} ({fmtRealYield(yieldUsd, brlRate)}
                      {pctLabel ? ` · ${pctLabel}` : ''})
                    </p>
                    {yieldUsd < 0 && !isGold && (
                      <p className="text-[11px] text-muted-foreground mt-0.5">{t("positions.entryCostNote")}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold">{fmtMoney(totalUsd, brlRate)}</p>
                    {hasEarnings && <p className={`text-xs ${yieldColor}`}>{fmtRealYield(yieldUsd, brlRate)}</p>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm" variant="outline" className="flex-1"
                    onClick={() => onNavigateTab('realyield')}
                  >
                    {t("positions.addMore")}
                  </Button>
                  <Button
                    size="sm" variant="destructive" className="flex-1"
                    disabled={!isWalletReady || busy}
                    onClick={async () => {
                      const res = await hook.withdraw();
                      if (res.success) {
                        clearFirstSeen(address, `rwa:${key}`);
                        clearInvestedBrl(address, `rwa:${key}`);

                        refreshAll();
                      }
                    }}
                  >
                    {hook.status === 'withdrawing' ? t("earn.redeeming") : t("common.redeem")}
                  </Button>
                </div>
              </Card>
            );
          });
        })()}
      </section>

      {/* Withdraw dialog */}
      <LiquidityWithdrawDialog
        open={!!withdrawTarget}
        onClose={() => setWithdrawTarget(null)}
        position={withdrawTarget}
        onConfirm={async (key) => {
          const ok = await liquidity.withdraw(key as LiquidityPoolKey);
          if (ok) {
            clearFirstSeen(address, `liq:${key}`);
            clearInvestedBrl(address, `liq:${key}`);

            refreshAll();
          }
          return ok;
        }}
        solPrice={solPrice}
        brlRate={brlRate}
        isWalletReady={isWalletReady}
      />

      <FarmingZapInDialog
        open={!!addMoreFarmingPool}
        onClose={() => setAddMoreFarmingPool(null)}
        pool={addMoreFarmingPool}
        onSuccess={() => {
          setAddMoreFarmingPool(null);
          refreshAll();
        }}
      />
    </div>
  );
};
