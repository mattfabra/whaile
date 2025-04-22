
import { useCallback } from 'react';
import { useWallet } from '@/contexts/WalletContext';
import { useToast } from '@/hooks/use-toast';
import { useTransactionHistory } from '@/components/trading/TransactionHistory';
import { clearChartCache } from '@/contexts/wallet/operations';

export const useTradeActions = () => {
  const { buyAsset, sellAsset, assets } = useWallet();
  const { toast } = useToast();
  const { addTransaction } = useTransactionHistory();

  const handleSwapDirection = useCallback((
    setSelectedCrypto: (crypto: string) => void,
    setTargetCrypto: (crypto: string) => void,
    setSearchQuery: (query: string) => void,
    setTargetSearchQuery: (query: string) => void,
    selectedCrypto: string,
    targetCrypto: string,
    searchQuery: string,
    targetSearchQuery: string,
  ) => {
    const tempCrypto = selectedCrypto;
    setSelectedCrypto(targetCrypto);
    setTargetCrypto(tempCrypto);
    
    const tempQuery = searchQuery;
    setSearchQuery(targetSearchQuery);
    setTargetSearchQuery(tempQuery);
  }, []);

  const executeTrade = useCallback(async (
    tradeType: 'buy' | 'sell' | 'swap',
    selectedCrypto: string,
    targetCrypto: string,
    amount: number,
    price: number,
    getCryptoName: (symbol: string) => string,
  ) => {
    try {
      // Log debug information before transaction
      console.log("== TRADE EXECUTION START ==");
      console.log(`Executing ${tradeType} trade:`, { 
        selectedCrypto, 
        targetCrypto, 
        amount,
        price,
        assetsBefore: JSON.parse(JSON.stringify(assets))
      });

      // Format amount and price to avoid floating point precision issues
      const formattedAmount = parseFloat(amount.toFixed(8));
      const formattedPrice = parseFloat(price.toFixed(8));

      if (tradeType === "swap" && targetCrypto) {
        // Get target price with consistent precision
        const targetPrice = formattedPrice;
        
        // Calculate value in USD with consistent precision
        const valueToSwap = parseFloat((formattedAmount * formattedPrice).toFixed(8));
        
        // Calculate amount to buy based on value with consistent precision
        const amountToBuy = parseFloat((valueToSwap / targetPrice).toFixed(8));
        
        // Get target crypto name
        const targetCryptoName = getCryptoName(targetCrypto);
        
        console.log(`SWAP DETAILS: ${formattedAmount} ${selectedCrypto} (${valueToSwap} USD) -> ${amountToBuy} ${targetCrypto}`);
        
        // First sell the source crypto with formatted values
        let sellSuccess = false;
        try {
          sellAsset(selectedCrypto, formattedAmount, formattedPrice);
          sellSuccess = true;
          console.log(`Successfully sold ${formattedAmount} ${selectedCrypto}`);
        } catch (error) {
          console.error("Error selling asset:", error);
          toast({
            title: "Swap Failed",
            description: error instanceof Error ? error.message : "Error selling asset",
            variant: "destructive"
          });
          return false;
        }
        
        // Only proceed with buy if sell was successful
        if (sellSuccess) {
          // Then buy the target crypto with formatted values
          buyAsset(targetCrypto, targetCryptoName, amountToBuy, targetPrice);
          console.log(`Successfully bought ${amountToBuy} ${targetCrypto}`);
          
          // Add transaction to history
          addTransaction({
            type: 'swap',
            symbol: selectedCrypto,
            targetSymbol: targetCrypto,
            amount: formattedAmount,
            price: formattedPrice
          });
          
          toast({
            title: "Swap Successful",
            description: `Successfully swapped ${formattedAmount} ${selectedCrypto} to ${amountToBuy.toFixed(6)} ${targetCrypto}`,
          });
          
          // Force clear cache to ensure portfolio is refreshed immediately
          await clearChartCache();
          console.log("Chart cache cleared after swap");
          
          console.log("== TRADE EXECUTION COMPLETE ==");
          console.log("Assets after swap:", JSON.parse(JSON.stringify(assets)));
          
          return true;
        }
        return false;
      } else if (tradeType === "buy") {
        const cryptoName = getCryptoName(selectedCrypto);
        
        console.log(`BUY: ${formattedAmount} ${selectedCrypto} at ${formattedPrice}`);
        
        // Execute buy with formatted values
        buyAsset(selectedCrypto, cryptoName, formattedAmount, formattedPrice);
        console.log(`Successfully bought ${formattedAmount} ${selectedCrypto}`);
        
        // Add transaction to history
        addTransaction({
          type: 'buy',
          symbol: selectedCrypto,
          amount: formattedAmount,
          price: formattedPrice
        });
        
        toast({
          title: "Purchase Successful",
          description: `Successfully bought ${formattedAmount} ${selectedCrypto}`,
        });
      } else if (tradeType === "sell") {
        console.log(`SELL: ${formattedAmount} ${selectedCrypto} at ${formattedPrice}`);
        
        // Execute sell with formatted values
        sellAsset(selectedCrypto, formattedAmount, formattedPrice);
        console.log(`Successfully sold ${formattedAmount} ${selectedCrypto}`);
        
        // Add transaction to history
        addTransaction({
          type: 'sell',
          symbol: selectedCrypto,
          amount: formattedAmount,
          price: formattedPrice
        });
        
        toast({
          title: "Sale Successful",
          description: `Successfully sold ${formattedAmount} ${selectedCrypto}`,
        });
      }
      
      // Force clear cache to ensure portfolio is refreshed
      await clearChartCache();
      console.log("Chart cache cleared after transaction");
      
      console.log("== TRADE EXECUTION COMPLETE ==");
      console.log("Assets after transaction:", JSON.parse(JSON.stringify(assets)));
      
      return true;
    } catch (error) {
      console.error("Trade execution error:", error);
      
      toast({
        title: "Transaction Failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive"
      });
      return false;
    }
  }, [addTransaction, buyAsset, sellAsset, toast, assets]);

  return {
    handleSwapDirection,
    executeTrade
  };
};
