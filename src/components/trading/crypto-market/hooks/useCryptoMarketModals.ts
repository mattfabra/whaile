import { useState, useCallback } from "react";
import type { CryptoPrice } from "@/services/crypto/types";

export const useCryptoMarketModals = () => {
  const [stakingModalOpen, setStakingModalOpen] = useState(false);
  const [lendingModalOpen, setLendingModalOpen] = useState(false);
  const [borrowingModalOpen, setBorrowingModalOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState("");

  const openStakingModal = useCallback((crypto: CryptoPrice) => {
    setSelectedAsset(crypto.symbol);
    setStakingModalOpen(true);
  }, []);

  const openLendingModal = useCallback((crypto: CryptoPrice) => {
    setSelectedAsset(crypto.symbol);
    setLendingModalOpen(true);
  }, []);

  const openBorrowingModal = useCallback((crypto: CryptoPrice) => {
    setSelectedAsset(crypto.symbol);
    setBorrowingModalOpen(true);
  }, []);

  const closeAllModals = useCallback(() => {
    setStakingModalOpen(false);
    setLendingModalOpen(false);
    setBorrowingModalOpen(false);
    setSelectedAsset("");
  }, []);

  return {
    stakingModalOpen,
    setStakingModalOpen,
    lendingModalOpen,
    setLendingModalOpen,
    borrowingModalOpen,
    setBorrowingModalOpen,
    selectedAsset,
    setSelectedAsset,
    openStakingModal,
    openLendingModal,
    openBorrowingModal,
    closeAllModals
  };
};