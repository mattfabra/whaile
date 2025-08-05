
import { useState } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { TradeDetails, TradeResult } from "../types";
import { collateralManagementService } from "@/contexts/wallet/hooks/borrowing/collateralManagementService";
import { toast } from "sonner";

export const useTradeActions = () => {
  const { 
    assets, 
    buyAsset, 
    sellAsset, 
    addAssetDirectly,
    setAssets // CRITICAL FIX: Expose setAssets for direct portfolio management
  } = useWallet();
  const { prices } = useCryptoPrices();
  
  // Execute trade based on trade type
  const executeTrade = async (tradeDetails: TradeDetails): Promise<TradeResult> => {
    try {
      const { 
        type, 
        fromCrypto, 
        toCrypto, 
        fromAmount, 
        toAmount, 
        price 
      } = tradeDetails;
      
      console.log(`Executing ${type} trade:`, tradeDetails);
      
      // Validate if the user has enough available balance (excluding locked collateral)
      const fromAsset = assets.find(a => a.symbol.toUpperCase() === fromCrypto.toUpperCase());
      
      if (!fromAsset) {
        return {
          success: false,
          message: `Ativo ${fromCrypto} não encontrado na carteira`,
        };
      }
      
      const availableBalance = collateralManagementService.getAvailableBalance(fromAsset.symbol, fromAsset.amount);
      const lockedAmount = collateralManagementService.getLockedAmount(fromAsset.symbol);
      
      if (availableBalance < fromAmount) {
        return {
          success: false,
          message: lockedAmount > 0 
            ? `Saldo insuficiente de ${fromCrypto}. Disponível: ${availableBalance.toFixed(6)}, Bloqueado como colateral: ${lockedAmount.toFixed(6)}`
            : `Saldo insuficiente de ${fromCrypto}. Disponível: ${availableBalance.toFixed(6)}`,
        };
      }
      
      // Get crypto names if not provided
      const fromCryptoName = tradeDetails.fromCryptoName || 
        fromAsset.name || 
        fromCrypto;
      
      const toCryptoInfo = prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase());
      const toCryptoName = tradeDetails.toCryptoName || 
        toCryptoInfo?.name || 
        toCrypto;
      
      // Execute trade based on type
      let success = false;
      
      if (type === "BUY") {
        // BUY - pay in USDT, receive the target crypto
        if (fromCrypto.toUpperCase() !== "USDT") {
          return {
            success: false,
            message: "Compras só podem ser realizadas com USDT",
          };
        }
        
        success = Boolean(buyAsset(toCrypto, toCryptoName, toAmount, price));
        
        if (success) {
          // Dispatch swap-transaction event for chart updates
          const swapTransactionEvent = new CustomEvent('swap-transaction', {
            detail: {
              type: 'buy',
              symbol: toCrypto,
              amount: toAmount,
              price: price,
              timestamp: Date.now()
            }
          });
          window.dispatchEvent(swapTransactionEvent);
        }
        
        if (!success) {
          return {
            success: false,
            message: `Falha ao comprar ${toCrypto}`,
          };
        }
      } 
      else if (type === "SELL") {
        // SELL - pay in the source crypto, receive USDT
        if (toCrypto.toUpperCase() !== "USDT") {
          return {
            success: false,
            message: "Vendas só podem ser convertidas para USDT",
          };
        }
        
        success = Boolean(sellAsset(fromCrypto, fromAmount, price));
        
        if (success) {
          // Dispatch swap-transaction event for chart updates
          const swapTransactionEvent = new CustomEvent('swap-transaction', {
            detail: {
              type: 'sell',
              symbol: fromCrypto,
              amount: fromAmount,
              price: price,
              timestamp: Date.now()
            }
          });
          window.dispatchEvent(swapTransactionEvent);
        }
        
        if (!success) {
          return {
            success: false,
            message: `Falha ao vender ${fromCrypto}`,
          };
        }
      } 
      else if (type === "SWAP") {
        console.log(`SWAP operation: ${fromAmount} ${fromCrypto} → ${toAmount} ${toCrypto}`);
        
        // Get current prices for both assets
        const fromCryptoPrice = prices.find(p => p.symbol.toUpperCase() === fromCrypto.toUpperCase())?.price || 0;
        const toCryptoPrice = prices.find(p => p.symbol.toUpperCase() === toCrypto.toUpperCase())?.price || 0;
        
        if (fromCryptoPrice <= 0 || toCryptoPrice <= 0) {
          return {
            success: false,
            message: `Não foi possível obter os preços atualizados para ${fromCrypto} ou ${toCrypto}`,
          };
        }
        
        // Calculate USD equivalent value
        const usdValue = fromAmount * fromCryptoPrice;
        console.log(`Value in USD: ${usdValue}`);
        
        // Calculate amount of target crypto to receive
        const targetAmount = usdValue / toCryptoPrice;
        console.log(`Target amount of ${toCrypto}: ${targetAmount}`);
        
        // CRITICAL FIX: Record the initial state of assets for debugging
        const initialAssets = [...assets];
        console.log("SWAP CRITICAL: Assets before swap:", initialAssets.map(a => `${a.symbol}: ${a.amount}`));
        
        // CRITICAL FIX: IMPROVED SWAP SEQUENCE
        // 1. Remove source asset completely if selling entire balance
        const DUST_THRESHOLD = 0.00001;
        
        // Find the asset to sell
        const sourceAssetIndex = assets.findIndex(
          a => a.symbol.toUpperCase() === fromCrypto.toUpperCase()
        );
        
        if (sourceAssetIndex === -1) {
          console.error(`Source asset ${fromCrypto} not found`);
          return {
            success: false,
            message: `Erro ao encontrar ${fromCrypto} na carteira`,
          };
        }
        
        // Check if we're selling the entire balance (or very close to it)
        const currentAmount = assets[sourceAssetIndex].amount;
        const isSellingAll = Math.abs(currentAmount - fromAmount) < DUST_THRESHOLD;
        
        console.log(`SWAP SOURCE: ${fromCrypto}, Amount: ${fromAmount}, Current: ${currentAmount}, Selling All: ${isSellingAll}`);
        
        // Create a new assets array to avoid mutation issues
        let updatedAssets = [...assets];
        
        // CRITICAL FIX: Direct asset removal for complete swaps
        if (isSellingAll) {
          console.log(`CRITICAL FIX: Removing ${fromCrypto} completely from portfolio`);
          updatedAssets = updatedAssets.filter((_, index) => index !== sourceAssetIndex);
        } else {
          // Partial swap - just reduce the amount
          updatedAssets[sourceAssetIndex] = {
            ...updatedAssets[sourceAssetIndex],
            amount: currentAmount - fromAmount
          };
          console.log(`Reduced ${fromCrypto} balance to: ${updatedAssets[sourceAssetIndex].amount}`);
        }
        
        // 2. Add the target asset
        const targetAssetIndex = updatedAssets.findIndex(
          a => a.symbol.toUpperCase() === toCrypto.toUpperCase()
        );
        
        if (targetAssetIndex >= 0) {
          // Update existing asset
          updatedAssets[targetAssetIndex] = {
            ...updatedAssets[targetAssetIndex],
            amount: updatedAssets[targetAssetIndex].amount + targetAmount
          };
          console.log(`Updated ${toCrypto} balance to: ${updatedAssets[targetAssetIndex].amount}`);
        } else {
          // Add new asset
          updatedAssets.push({
            symbol: toCrypto,
            name: toCryptoName,
            amount: targetAmount,
            value: usdValue
          });
          console.log(`Added new asset ${toCrypto} with amount: ${targetAmount}`);
        }
        
        // CRITICAL FIX: Update the wallet state directly with the new assets array
        console.log("CRITICAL: Setting new assets array directly");
        console.log("Updated assets:", updatedAssets.map(a => `${a.symbol}: ${a.amount}`));
        setAssets(updatedAssets);
        
        // Force a small delay to ensure state update completes
        await new Promise(resolve => setTimeout(resolve, 50));
        
        // ENHANCED: Dispatch both events for maximum compatibility
        const swapTransactionEvent = new CustomEvent('swap-transaction', {
          detail: {
            type: 'swap',
            symbol: toCrypto,
            targetSymbol: toCrypto,
            fromSymbol: fromCrypto,
            amount: targetAmount,
            fromAmount: fromAmount,
            price: toCryptoPrice,
            fromPrice: fromCryptoPrice,
            timestamp: Date.now(),
            usdValue: usdValue
          }
        });
        window.dispatchEvent(swapTransactionEvent);
        
        // Dispatch comprehensive swap completion event
        const portfolioUpdateEvent = new CustomEvent('portfolio-updated', {
          detail: { 
            timestamp: Date.now(),
            source: 'swap-operation-complete',
            fromCrypto,
            toCrypto,
            fromAmount,
            toAmount: targetAmount,
            usdValue,
            fromCryptoPrice,
            toCryptoPrice,
            fullSwap: isSellingAll
          }
        });
        
        // Dispatch the event to notify other components
        window.dispatchEvent(portfolioUpdateEvent);
        
        // Add a delayed final refresh to ensure UI updates
        setTimeout(() => {
          const finalRefreshEvent = new CustomEvent('portfolio-updated', {
            detail: { 
              timestamp: Date.now(),
              source: 'swap-final-refresh',
              operation: 'swap',
              forceCleanup: true
            }
          });
          window.dispatchEvent(finalRefreshEvent);
          
          // CRITICAL FIX: Second verification cleanup to ensure no dust remains
          const currentAssets = [...assets];
          const dustAssets = currentAssets.filter(a => a.amount <= DUST_THRESHOLD && a.amount > 0);
          
          if (dustAssets.length > 0) {
            console.log("CRITICAL: Second-pass dust cleanup:", dustAssets.map(a => a.symbol));
            const cleanedAssets = currentAssets.filter(a => a.amount > DUST_THRESHOLD || a.amount === 0);
            setAssets(cleanedAssets);
          }
        }, 300);
        
        success = true;
        console.log(`Swap completed successfully: ${fromAmount} ${fromCrypto} → ${targetAmount} ${toCrypto}`);
      }
      
      if (success) {
        return {
          success: true,
          message: "Operação realizada com sucesso",
        };
      } else {
        return {
          success: false,
          message: "Falha ao processar a operação. Tente novamente.",
        };
      }
    } catch (error) {
      console.error("Trade execution error:", error);
      return {
        success: false,
        message: "Erro ao executar a transação",
        errorDetails: error instanceof Error ? error.message : "Erro desconhecido",
      };
    }
  };
  
  return { executeTrade };
};
