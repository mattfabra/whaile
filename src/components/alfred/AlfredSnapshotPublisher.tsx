/**
 * Mantém a foto financeira do usuário sempre publicada no servidor.
 *
 * Sem isso, o Whaile do WhatsApp precisaria recalcular tudo por conta própria
 * (motor paralelo) e os números divergiriam dos cards do site.
 */
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { useKaminoLendingPositions } from "@/hooks/lending/useKaminoLendingPositions";
import { useKaminoBorrowPositions } from "@/hooks/lending/useKaminoBorrowPositions";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { buildAlfredUserAssets } from "@/services/alfred/buildUserAssets";
import { publishAlfredSnapshot } from "@/services/alfred/publishSnapshot";
import { subscribeToPortfolioUpdate } from "@/utils/portfolioEvents";
import { publishPortfolioPnl } from '@/services/alfred/portfolioPnl';
import { publishPortfolioAnalytics } from '@/services/alfred/portfolioAnalytics';
import { readReferenceLedger, writeReferenceLedger, reconcileReferencePnl, applyReferenceSwaps, type ReferenceHolding } from '@/services/alfred/portfolioReference';
import { readInternalSwaps } from '@/services/alfred/portfolioInternalSwaps';
import { analyticsHoldings } from '@/services/alfred/analyticsHoldings';

export const AlfredSnapshotPublisher = () => {
  const { user } = useAuth();
  const { address, solBalance, tokens, isLoadingBalance } = useUnifiedWallet();
  const { prices: cryptoPrices } = useCryptoPrices();
  const earn = usePositionsSnapshot();
  const { positions: lendingPositions } = useKaminoLendingPositions(address);
  const { snapshot: borrowSnap } = useKaminoBorrowPositions(address);

  // Toda operação concluída (site ou WhatsApp) dispara `portfolio-updated`.
  // Nesse caso publicamos imediatamente, sem o intervalo mínimo, para o Whaile
  // dos dois canais já enxergar a posição recém-criada ou resgatada.
  const [opTick, setOpTick] = useState(0);
  const publishedTick = useRef(0);
  useEffect(() => subscribeToPortfolioUpdate(() => setOpTick((t) => t + 1)), []);

  useEffect(() => {
    if (!user?.id || !address || isLoadingBalance || !earn.isReady) return;

    const snapshot = buildAlfredUserAssets({
      walletStatus: "connected",
      solBalance,
      tokens: (tokens || []) as any,
      earn,
      cryptoPrices,
      lendingPositions: lendingPositions || [],
      borrowSnap,
    });

    const force = publishedTick.current !== opTick;
    let cancelled = false;
    if (snapshot.portfolioPnl) {
      const owner = `${user.id}:${address}`;
      const canonicalIds = new Set(analyticsHoldings(snapshot, symbol => symbol === 'SOL' ? earn.solPrice :
        ['USDC', 'USDT'].includes(symbol) ? 1 : cryptoPrices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase())?.price ?? 0).map(h => h.id));
      const holdings: ReferenceHolding[] = snapshot.portfolioPnl.assets.filter(asset =>
        asset.id.includes(':') || canonicalIds.has(asset.id)).map(asset => {
        let amount = asset.id === 'native:SOL' ? solBalance : tokens.find(t => t.mint === asset.id)?.amount;
        let id = asset.id;
        let costBrl = asset.costBrl;
        const [kind, index] = asset.id.split(':');
        if (kind === 'staking') {
          const p = earn.stakingPositions[Number(index)];
          id = `staking:${p?.type ?? index}`;
          amount = p?.tokenBalance;
        } else if (kind === 'rwa') {
          const p = earn.rwaPositions[Number(index)];
          id = `rwa:${p?.productKey ?? index}`;
          amount = p?.balance;
          // Reuse existing frozen BRL records. No extra position readers or FX conversion.
          try {
            const records = JSON.parse(localStorage.getItem('whaile:invested-basis') || '{}');
            const recorded = records[`${address.toLowerCase()}::${id}`];
            if (typeof recorded === 'number' && Number.isFinite(recorded) && recorded > 0) costBrl = recorded;
            const assetKey = ({ 'ondo-dr': 'ONDO-USDY-DR', maple: 'MAPLE-SYRUPUSDC', gold: 'PAXOS-PAXG-GOLD' } as Record<string, string>)[p?.productKey ?? ''];
            if (assetKey) {
              const deposits = JSON.parse(localStorage.getItem('whaile:rwa-cost-basis:v1') || '{}')[`${address.toLowerCase()}::${assetKey}`];
              if (Array.isArray(deposits) && deposits.length > 0 && deposits.every(d => typeof d.brl === 'number' && Number.isFinite(d.brl) && d.brl > 0 && typeof d.tx === 'string' && d.tx.length > 0)) {
                costBrl = deposits.reduce((sum, d) => sum + d.brl, 0);
              }
            }
          } catch { /* Unknown cost gets an explicitly labelled observation reference. */ }
        } else if (kind === 'lending') {
          const p = snapshot.positions?.lending?.[Number(index)];
          id = `lending:${p?.productKey ?? p?.token ?? index}:${p?.obligation ?? ''}`;
          amount = p?.amount;
        } else if (kind === 'liquidity' || kind === 'farming') {
          // Existing frozen position cost takes priority; no unit-price inference for pairs.
          amount = 1;
        }
        return { id, symbol: asset.symbol, amount: amount ?? 1, currentBrl: asset.currentBrl, costBrl };
      });
      void (async () => {
        const previous = readReferenceLedger(owner);
        const swaps = previous ? await readInternalSwaps(user.id, address, previous, opTick).catch(() => []) : [];
        if (cancelled) return;
        const result = reconcileReferencePnl(holdings, previous ? applyReferenceSwaps(previous, swaps) : null, new Date().toISOString());
        writeReferenceLedger(owner, result.ledger);
        publishPortfolioPnl(address, { ...result.pnl, usesReference: result.usesReference, referenceAt: result.ledger.startedAt });
      })();
    }
    if (snapshot.portfolioAnalytics) publishPortfolioAnalytics(address, snapshot.portfolioAnalytics);
    publishedTick.current = opTick;

    void publishAlfredSnapshot({ userId: user.id, walletAddress: address, snapshot, force });
    return () => { cancelled = true; };
  }, [
    user?.id,
    address,
    isLoadingBalance,
    solBalance,
    tokens,
    earn,
    cryptoPrices,
    lendingPositions,
    borrowSnap,
    opTick,
  ]);

  return null;
};
