import { useState, useEffect, useMemo } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

export const useBuyCrypto = (token: string, onClose: () => void) => {
  const [usdAmount, setUsdAmount] = useState<string>("");
  const [loading, setLoading] = useState(false);
  
  const { assets, buyAsset } = useWallet();
  const { prices } = useCryptoPrices();
  const { toast } = useToast();
  
  // Get USDT balance
  const usdtBalance = useMemo(() => {
    const usdtAsset = assets.find(asset => asset.symbol.toLowerCase() === 'usdt');
    return usdtAsset?.amount || 0;
  }, [assets]);
  
  // Get crypto data
  const cryptoData = useMemo(() => {
    return prices.find(crypto => 
      crypto.symbol.toLowerCase() === token.toLowerCase()
    );
  }, [prices, token]);
  
  const currentPrice = cryptoData?.price || 0;
  
  // Calculate amounts
  const usdValue = parseFloat(usdAmount || "0");
  const cryptoAmount = currentPrice > 0 ? usdValue / currentPrice : 0;
  const totalCost = usdValue; // In a real implementation, this might include fees
  
  const canPurchase = useMemo(() => {
    return (
      usdValue > 0 &&
      usdValue <= usdtBalance &&
      currentPrice > 0 &&
      !loading
    );
  }, [usdValue, usdtBalance, currentPrice, loading]);
  
  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(2) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(2) + 'K';
    } else if (num < 0.01) {
      return num.toFixed(6);
    } else {
      return num.toFixed(2);
    }
  };
  
  const recordTransaction = async (userId: string) => {
    try {
      const { error } = await supabase
        .from('transactions')
        .insert({
          user_id: userId,
          transaction_type: 'buy',
          from_asset: 'USDT',
          to_asset: token.toUpperCase(),
          from_amount: usdValue,
          to_amount: cryptoAmount,
          price: currentPrice,
          status: 'confirmed',
          metadata: {
            source: 'crypto_details_buy'
          }
        });
      
      if (error) {
        console.error('Error recording transaction:', error);
      }
    } catch (error) {
      console.error('Error recording transaction:', error);
    }
  };
  
  const handlePurchase = async () => {
    if (!canPurchase) return;
    
    setLoading(true);
    
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      // Execute the purchase through wallet context
      buyAsset(
        token.toUpperCase(),
        cryptoData?.name || token,
        cryptoAmount,
        currentPrice
      );
      
      // Purchase executed - assume success for UI flow
      // Record transaction in Supabase if user is authenticated
      if (user) {
        await recordTransaction(user.id);
      }
      
      toast({
        title: "Compra realizada com sucesso!",
        description: `Você comprou ${formatNumber(cryptoAmount)} ${token.toUpperCase()} por $${formatNumber(usdValue)}`,
      });
      
      // Clear form and close dialog
      setUsdAmount("");
      onClose();
      
      // Dispatch event for portfolio updates
      const purchaseEvent = new CustomEvent('crypto-purchase', {
        detail: {
          symbol: token.toUpperCase(),
          amount: cryptoAmount,
          usdAmount: usdValue,
          price: currentPrice,
          timestamp: Date.now()
        }
      });
      window.dispatchEvent(purchaseEvent);
    } catch (error) {
      console.error('Error during purchase:', error);
      toast({
        title: "Erro na compra",
        description: "Ocorreu um erro durante a compra. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  
  return {
    usdAmount,
    setUsdAmount,
    cryptoAmount,
    currentPrice,
    usdtBalance,
    loading,
    cryptoData,
    totalCost,
    canPurchase,
    handlePurchase,
    formatNumber
  };
};