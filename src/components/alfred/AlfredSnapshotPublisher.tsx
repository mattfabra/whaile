/**
 * Mantém a foto financeira do usuário sempre publicada no servidor.
 *
 * Sem isso, o Alfred do WhatsApp precisaria recalcular tudo por conta própria
 * (motor paralelo) e os números divergiriam dos cards do site.
 */
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { usePositionsSnapshot } from "@/hooks/positions/usePositionsSnapshot";
import { useKaminoLendingPositions } from "@/hooks/lending/useKaminoLendingPositions";
import { useKaminoBorrowPositions } from "@/hooks/lending/useKaminoBorrowPositions";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { buildAlfredUserAssets } from "@/services/alfred/buildUserAssets";
import { publishAlfredSnapshot } from "@/services/alfred/publishSnapshot";

export const AlfredSnapshotPublisher = () => {
  const { user } = useAuth();
  const { address, solBalance, tokens, isLoadingBalance } = useUnifiedWallet();
  const { prices: cryptoPrices } = useCryptoPrices();
  const earn = usePositionsSnapshot();
  const { positions: lendingPositions } = useKaminoLendingPositions(address);
  const { snapshot: borrowSnap } = useKaminoBorrowPositions(address);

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

    void publishAlfredSnapshot({ userId: user.id, walletAddress: address, snapshot });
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
  ]);

  return null;
};
