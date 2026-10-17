/**
 * HOOK: useSwapPanelState (v2 — rewritten)
 * 
 * Gerencia o estado do painel de swap com saldos REAIS on-chain.
 * Cotações vêm EXCLUSIVAMENTE do Jupiter — sem depender do CoinGecko.
 */

import { useState, useEffect, useCallback, useMemo } from "react";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useJupiterSwap } from "@/hooks/useJupiterSwap";
import { formatCurrency, parseFormattedNumber } from "../utils/formatters";
import { TradeFormProps } from "../types";
import debounce from 'lodash/debounce';
import { JupiterTokenInfo, jupiterService } from '@/services/solana/jupiterService';
import { useCryptoPrice } from '@/hooks/useCryptoPrice';

export const useSwapPanelState = (onConfirm: TradeFormProps["onConfirm"], initialFromCrypto?: string) => {
  const [fromCrypto, setFromCrypto] = useState<string>(initialFromCrypto || "");
  const [toCrypto, setToCrypto] = useState<string>("");
  const [selectedFrom, setSelectedFrom] = useState<JupiterTokenInfo>();
  const [selectedTo, setSelectedTo] = useState<JupiterTokenInfo>();
  const [amount, setAmount] = useState<string>("");
  const [parsedAmount, setParsedAmount] = useState<number>(0);
  const [isSufficientBalance, setIsSufficientBalance] = useState(true);
  const [isCalculating, setIsCalculating] = useState(false);

  // Saldos on-chain reais
  const { assets: onchainAssets, getAssetBalance, isLoading: isAssetsLoading, isOnChain } = useOnchainAssets({ mintPricing: true, includeInvestmentTokens: true });
  const { prices, isLoading: isPricesLoading } = useCryptoPrices();
  const fromToken = selectedFrom?.symbol === fromCrypto ? selectedFrom : jupiterService.findTokenBySymbol(fromCrypto) || undefined;
  const toToken = selectedTo?.symbol === toCrypto ? selectedTo : jupiterService.findTokenBySymbol(toCrypto) || undefined;
  const { price: fromUsdPrice } = useCryptoPrice(fromCrypto, fromToken?.address);
  const { price: toUsdPrice } = useCryptoPrice(toCrypto, toToken?.address);
  const selectFromToken = useCallback((symbol: string, token: JupiterTokenInfo) => { setSelectedFrom(token); setFromCrypto(symbol); }, []);
  const selectToToken = useCallback((symbol: string, token: JupiterTokenInfo) => { setSelectedTo(token); setToCrypto(symbol); }, []);

  // Jupiter — cotações reais
  const { quote: jupiterQuote, isLoadingQuote, fetchQuote, clearQuote, quoteError, isJupiterAvailable } = useJupiterSwap();

  const fromCryptoBalance = useMemo(() => {
    if (!fromCrypto) return 0;
    if (fromToken?.address) return onchainAssets.find(a => a.address === fromToken.address)?.amount || 0;
    return getAssetBalance(fromCrypto);
  }, [fromCrypto, getAssetBalance, fromToken?.address, onchainAssets]);

  useEffect(() => {
    if (fromCrypto) {
      console.log(`💰 [SWAP] ${fromCrypto} balance: ${fromCryptoBalance} (on-chain: ${isOnChain})`);
    }
  }, [fromCrypto, fromCryptoBalance, isOnChain]);

  // Prices from Jupiter quote (NOT CoinGecko)
  const fromCryptoPrice = useMemo(() => {
    if (jupiterQuote && jupiterQuote.inputAmount > 0) {
      return jupiterQuote.outputAmount / jupiterQuote.inputAmount;
    }
    // Fallback to CoinGecko only for display, never for blocking
    const p = prices.find(p => p.symbol.toUpperCase() === fromCrypto.toUpperCase());
    return p?.price || 0;
  }, [jupiterQuote, prices, fromCrypto]);

  const toCryptoPrice = useMemo(() => {
    if (jupiterQuote && jupiterQuote.outputAmount > 0) {
      return jupiterQuote.inputAmount / jupiterQuote.outputAmount;
    }
    const p = prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase());
    return p?.price || 0;
  }, [jupiterQuote, prices, toCrypto]);

  // Fetch Jupiter quote when tokens and amount change
  useEffect(() => {
    if (fromCrypto && toCrypto && parsedAmount > 0) {
      fetchQuote(fromCrypto, toCrypto, parsedAmount, { inputToken: fromToken, outputToken: toToken });
    } else {
      clearQuote();
    }
  }, [fromCrypto, toCrypto, parsedAmount, fetchQuote, clearQuote, selectedFrom, selectedTo]);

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

  // Check sufficient balance (on-chain)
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
      setSelectedFrom(toToken);
      setSelectedTo(fromToken);
      setAmount("");
      setParsedAmount(0);
      clearQuote();
    }
  }, [fromCrypto, toCrypto, clearQuote, fromToken, toToken]);

  const handleMaxClick = useCallback(() => {
    if (fromCrypto && fromCryptoBalance > 0) {
      const isNativeToken = fromToken?.address === 'So11111111111111111111111111111111111111112' || (!fromToken && fromCrypto.toUpperCase() === 'SOL');
      const maxAmount = isNativeToken 
        ? Math.max(0, fromCryptoBalance - 0.01)
        : fromCryptoBalance;
      setAmount(formatCurrency(maxAmount, 8));
      setParsedAmount(maxAmount);
      console.log(`🎯 [SWAP] Max clicked: ${maxAmount} ${fromCrypto}`);
    }
  }, [fromCryptoBalance, fromCrypto, fromToken?.address]);

  //
  // handleConfirm — NO CoinGecko dependency. Only Jupiter quote matters.
  //
  const handleConfirm = useCallback(() => {
    if (isAssetsLoading) {
      console.log('⏳ [SWAP] Confirm blocked - assets still loading');
      return;
    }
    
    // CRITICAL: NO fromCryptoPrice/toCryptoPrice check here!
    // The only requirements are: tokens selected, amount > 0, balance sufficient, Jupiter quote available
    if (!fromCrypto || !toCrypto || parsedAmount <= 0 || !isSufficientBalance) {
      console.log('❌ [SWAP] Confirm blocked:', { fromCrypto, toCrypto, parsedAmount, isSufficientBalance });
      return;
    }

    if (!jupiterQuote) {
      console.log('⚠️ [SWAP] Confirm blocked - no Jupiter quote available');
      return;
    }

    const amountToReceive = jupiterQuote.outputAmount;
    const fee = jupiterQuote.fee;
    const exchangeRate = jupiterQuote.inputAmount > 0 ? jupiterQuote.outputAmount / jupiterQuote.inputAmount : 0;
    
    console.log(`✅ [SWAP] Confirming: ${parsedAmount} ${fromCrypto} → ${amountToReceive.toFixed(6)} ${toCrypto}`);
    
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
      price: exchangeRate,
      fee,
      availableBalance: fromCryptoBalance,
      fromCryptoName,
      toCryptoName,
      fromToken,
      toToken,
    });
  }, [
    parsedAmount, isSufficientBalance, fromCrypto, toCrypto,
    prices, fromCryptoBalance, onchainAssets, onConfirm,
    isAssetsLoading, jupiterQuote, fromToken, toToken,
  ]);

  const isLoading = isPricesLoading || isCalculating || isAssetsLoading || isLoadingQuote;
  const canCalculate = Boolean(fromCrypto && toCrypto && parsedAmount > 0);

  return {
    fromToken, toToken, selectFromToken, selectToToken,
    fromPriceUsd: fromUsdPrice?.price || 0,
    toPriceUsd: toUsdPrice?.price || 0,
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
    jupiterQuote,
    isLoadingQuote,
    quoteError,
    isJupiterAvailable,
  };
};
