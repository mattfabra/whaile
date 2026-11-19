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
    if (snapshot.portfolioPnl) publishPortfolioPnl(address, snapshot.portfolioPnl);
    if (snapshot.portfolioAnalytics) publishPortfolioAnalytics(address, snapshot.portfolioAnalytics);
    publishedTick.current = opTick;

    void publishAlfredSnapshot({ userId: user.id, walletAddress: address, snapshot, force });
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
