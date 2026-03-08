/**
 * HOOK: useSwapPanelState
 * 
 * Gerencia o estado do painel de swap com saldos REAIS on-chain.
 * Integrado com Jupiter V6 API para cotações reais na Solana.
 * 
 * REGRAS IMUTÁVEIS (CADEADO):
 * 1. Saldos vêm de useOnchainAssets (ETH via getBalance, ERC20 via balanceOf)
 * 2. Cotações vêm do Jupiter V6 API (Solana) com fallback para cálculo por preços
 * 3. Nenhum dado mockado ou estimado para saldos
 * 4. ETH aparece como opção (conversão automática via WETH internamente)
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useJupiterSwap } from "@/hooks/useJupiterSwap";
import { formatCurrency, parseFormattedNumber } from "../utils/formatters";
import { TradeFormProps } from "../types";
import debounce from 'lodash/debounce';

export const useSwapPanelState = (onConfirm: TradeFormProps["onConfirm"], initialFromCrypto?: string) => {
  const [fromCrypto, setFromCrypto] = useState<string>(initialFromCrypto || "");
  const [toCrypto, setToCrypto] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [parsedAmount, setParsedAmount] = useState<number>(0);
  const [isSufficientBalance, setIsSufficientBalance] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);

  // ═══════════════════════════════════════════════════════════════════
  // SALDOS ON-CHAIN REAIS (não mockados)
  // ═══════════════════════════════════════════════════════════════════
  const { assets: onchainAssets, getAssetBalance, isLoading: isAssetsLoading, isOnChain } = useOnchainAssets();
  const { prices, isLoading: isPricesLoading } = useCryptoPrices();

  // ═══════════════════════════════════════════════════════════════════
  // JUPITER V6 - Cotações reais via Solana
  // ═══════════════════════════════════════════════════════════════════
  const { quote: jupiterQuote, isLoadingQuote, fetchQuote, clearQuote, quoteError, isJupiterAvailable } = useJupiterSwap();

  // Get from crypto balance from on-chain source
  const fromCryptoBalance = useMemo(() => {
    if (!fromCrypto) return 0;
    return getAssetBalance(fromCrypto);
  }, [fromCrypto, getAssetBalance]);

  // Debug log for balance tracking
  useEffect(() => {
    if (fromCrypto) {
      console.log(`💰 [SWAP] ${fromCrypto} balance: ${fromCryptoBalance} (on-chain: ${isOnChain})`);
    }
  }, [fromCrypto, fromCryptoBalance, isOnChain]);

  // Get prices
  const fromPrice = useMemo(() => 
    fromCrypto ? prices.find(p => p.symbol.toUpperCase() === fromCrypto.toUpperCase()) : undefined,
    [prices, fromCrypto]
  );
  
  const toPrice = useMemo(() => 
    toCrypto ? prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase()) : undefined,
    [prices, toCrypto]
  );
  
  const fromCryptoPrice = fromPrice?.price || 0;
  const toCryptoPrice = toPrice?.price || 0;

  // ═══════════════════════════════════════════════════════════════════
  // JUPITER QUOTE: Buscar cotação automaticamente quando tokens e valor mudam
  // ═══════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (fromCrypto && toCrypto && parsedAmount > 0) {
      fetchQuote(fromCrypto, toCrypto, parsedAmount);
    } else {
      clearQuote();
    }
  }, [fromCrypto, toCrypto, parsedAmount, fetchQuote, clearQuote]);

  // Debounced amount change handler
  const debouncedAmountChange = useCallback(
    debounce((value: string) => {
      if (value === "") {
        setParsedAmount(0);
        setIsCalculating(false);
        return;
      }
      
      if (!/^[0-9.,]*$/.test(value)) {
        setIsCalculating(false);
        return;
      }
      
      const parsedValue = parseFormattedNumber(value);
      setParsedAmount(parsedValue);
      setIsCalculating(false);
    }, 300),
    []
  );

  const handleAmountChange = useCallback((value: string) => {
    setAmount(value);
    setIsCalculating(true);
    debouncedAmountChange(value);
  }, [debouncedAmountChange]);

  // Check if user has sufficient balance (using ON-CHAIN data)
  useEffect(() => {
    if (!fromCrypto || parsedAmount <= 0) {
      setIsSufficientBalance(true);
      return;
    }
    const hasSufficientBalance = fromCryptoBalance >= parsedAmount;
    setIsSufficientBalance(hasSufficientBalance);
    
    if (!hasSufficientBalance) {
      console.log(`⚠️ [SWAP] Insufficient balance: need ${parsedAmount} ${fromCrypto}, have ${fromCryptoBalance}`);
    }
  }, [parsedAmount, fromCryptoBalance, fromCrypto]);

  const handleSwapCryptos = useCallback(() => {
    if (fromCrypto && toCrypto) {
      setFromCrypto(toCrypto);
      setToCrypto(fromCrypto);
      setAmount("");
      setParsedAmount(0);
      clearQuote();
    }
  }, [fromCrypto, toCrypto, clearQuote]);

  const handleMaxClick = useCallback(() => {
    if (fromCrypto && fromCryptoBalance > 0) {
      // For native SOL, leave a small amount for fees
      const isNativeToken = fromCrypto.toUpperCase() === 'SOL' || fromCrypto.toUpperCase() === 'ETH' || fromCrypto.toUpperCase() === 'BNB';
      const maxAmount = isNativeToken 
        ? Math.max(0, fromCryptoBalance - 0.01) // Reserve for fees
        : fromCryptoBalance;
      
      setAmount(formatCurrency(maxAmount, 8));
      setParsedAmount(maxAmount);
      console.log(`🎯 [SWAP] Max clicked: ${maxAmount} ${fromCrypto} (native: ${isNativeToken})`);
    }
  }, [fromCryptoBalance, fromCrypto]);

  const handleConfirm = useCallback(() => {
    // 🔥 CRITICAL: Bloquear se assets ainda estão carregando (race condition fix)
    if (isAssetsLoading) {
      console.log('⏳ [SWAP] Confirm blocked - assets still loading');
      return;
    }
    
    if (
      !fromCrypto ||
      !toCrypto ||
      parsedAmount <= 0 ||
      !isSufficientBalance ||
      fromCryptoPrice <= 0 ||
      toCryptoPrice <= 0
    ) {
      console.log('❌ [SWAP] Confirm blocked:', {
        fromCrypto,
        toCrypto,
        parsedAmount,
        isSufficientBalance,
        fromCryptoPrice,
        toCryptoPrice,
        isAssetsLoading
      });
      return;
    }

    // Use Jupiter quote if available, otherwise fallback to price calculation
    let amountToReceive: number;
    let fee: number;

    if (jupiterQuote) {
      amountToReceive = jupiterQuote.outputAmount;
      fee = jupiterQuote.fee;
      console.log(`✅ [SWAP] Using Jupiter quote: ${parsedAmount} ${fromCrypto} → ${amountToReceive.toFixed(6)} ${toCrypto}`);
    } else {
      const totalValueInUsd = parsedAmount * fromCryptoPrice;
      amountToReceive = totalValueInUsd / toCryptoPrice;
      fee = 0;
      console.log(`✅ [SWAP] Using price calc: ${parsedAmount} ${fromCrypto} → ${amountToReceive.toFixed(6)} ${toCrypto}`);
    }
    
    // Get asset names from on-chain assets or prices
    const fromAsset = onchainAssets.find(a => a.symbol.toUpperCase() === fromCrypto.toUpperCase());
    const fromCryptoName = fromAsset?.name || fromCrypto;
    
    const toCryptoInfo = prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase());
    const toCryptoName = toCryptoInfo?.name || toCrypto;

    onConfirm({
      type: "SWAP",
      fromCrypto,
      toCrypto,
      fromAmount: parsedAmount,
      toAmount: amountToReceive,
      price: fromCryptoPrice / toCryptoPrice,
      fee,
      availableBalance: fromCryptoBalance,
      fromCryptoName,
      toCryptoName,
    });
  }, [
    parsedAmount,
    isSufficientBalance,
    fromCryptoPrice,
    toCryptoPrice,
    fromCrypto,
    toCrypto,
    prices,
    fromCryptoBalance,
    onchainAssets,
    onConfirm,
    isAssetsLoading,
    jupiterQuote,
  ]);

  const isLoading = isPricesLoading || isCalculating || isAssetsLoading || isLoadingQuote;
  const canCalculate = Boolean(fromCrypto && toCrypto && parsedAmount > 0);

  return {
    fromCrypto, setFromCrypto,
    toCrypto, setToCrypto,
    amount, setAmount,
    parsedAmount,
    isSufficientBalance,
    fromCryptoBalance,
    prices,
    handleAmountChange,
    handleSwapCryptos,
    handleMaxClick,
    handleConfirm,
    fromCryptoPrice,
    toCryptoPrice,
    isLoading,
    canCalculate,
    isOnChain,
    isAssetsLoading,
    // Jupiter data
    jupiterQuote,
    isLoadingQuote,
    quoteError,
    isJupiterAvailable,
  };
};
