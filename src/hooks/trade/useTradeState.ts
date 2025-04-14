
import { useState } from 'react';
import { CryptoPrice } from '@/services/crypto/types';
import { validateTransaction, getErrorMessage } from '@/components/trading/quick-trade/utils';
import { useWallet } from '@/contexts/WalletContext';

export const useTradeState = () => {
  const [amount, setAmount] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [tradeType, setTradeType] = useState<"buy" | "sell" | "swap">("buy");
  const [selectedCrypto, setSelectedCrypto] = useState("");
  const [targetCrypto, setTargetCrypto] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [targetSearchQuery, setTargetSearchQuery] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [showTargetDropdown, setShowTargetDropdown] = useState(false);

  const { balance, assets } = useWallet();

  const validateTradeState = (prices: CryptoPrice[]) => {
    const isValid = validateTransaction(
      selectedCrypto,
      amount,
      tradeType,
      targetCrypto,
      balance,
      assets,
      prices
    );

    const error = getErrorMessage(
      selectedCrypto,
      amount,
      tradeType,
      targetCrypto,
      balance,
      assets,
      prices
    );

    return { isValid, error };
  };

  return {
    amount,
    setAmount,
    showConfirm,
    setShowConfirm,
    tradeType,
    setTradeType,
    selectedCrypto,
    setSelectedCrypto,
    targetCrypto,
    setTargetCrypto,
    searchQuery,
    setSearchQuery,
    targetSearchQuery,
    setTargetSearchQuery,
    showDropdown,
    setShowDropdown,
    showTargetDropdown,
    setShowTargetDropdown,
    validateTradeState,
  };
};
