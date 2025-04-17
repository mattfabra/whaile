
import { useCallback } from 'react';
import { useWallet } from '@/contexts/WalletContext';
import { useToast } from '@/hooks/use-toast';
import { useTransactionHistory } from '@/components/trading/TransactionHistory';

export const useTradeActions = () => {
  const { buyAsset, sellAsset } = useWallet();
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

  const executeTrade = useCallback((
    tradeType: 'buy' | 'sell' | 'swap',
    selectedCrypto: string,
    targetCrypto: string,
    amount: number,
    price: number,
    getCryptoName: (symbol: string) => string,
  ) => {
    try {
      console.log(`Executing ${tradeType} trade:`, { 
        selectedCrypto, 
        targetCrypto, 
        amount, 
        price 
      });

      if (tradeType === "swap" && targetCrypto) {
        // Handle swap logic
        const targetPrice = price;
        const valueToSwap = amount * price;
        const targetCryptoName = getCryptoName(targetCrypto);
        
        // First sell the source crypto
        sellAsset(selectedCrypto, amount, price);
        console.log(`Sold ${amount} ${selectedCrypto} at $${price}`);
        
        // Calculate amount to buy
        const amountToBuy = valueToSwap / targetPrice;
        
        // Then buy the target crypto
        buyAsset(targetCrypto, targetCryptoName, amountToBuy, targetPrice);
        console.log(`Bought ${amountToBuy} ${targetCrypto} at $${targetPrice}`);
        
        // Add to transaction history
        addTransaction({
          type: 'swap',
          symbol: selectedCrypto,
          targetSymbol: targetCrypto,
          amount: amount,
          price: price
        });
        
        toast({
          title: "Swap Successful",
          description: `Successfully swapped ${amount} ${selectedCrypto} to ${amountToBuy.toFixed(6)} ${targetCrypto}`,
        });
      } else if (tradeType === "buy") {
        const cryptoName = getCryptoName(selectedCrypto);
        
        // Execute buy
        buyAsset(selectedCrypto, cryptoName, amount, price);
        console.log(`Bought ${amount} ${selectedCrypto} at $${price}`);
        
        // Add to transaction history
        addTransaction({
          type: 'buy',
          symbol: selectedCrypto,
          amount: amount,
          price: price
        });
        
        toast({
          title: "Purchase Successful",
          description: `Successfully bought ${amount} ${selectedCrypto}`,
        });
      } else if (tradeType === "sell") {
        // Execute sell
        sellAsset(selectedCrypto, amount, price);
        console.log(`Sold ${amount} ${selectedCrypto} at $${price}`);
        
        // Add to transaction history
        addTransaction({
          type: 'sell',
          symbol: selectedCrypto,
          amount: amount,
          price: price
        });
        
        toast({
          title: "Sale Successful",
          description: `Successfully sold ${amount} ${selectedCrypto}`,
        });
      }
      
      // Force clear cache to ensure portfolio is refreshed
      localStorage.removeItem('portfolio_chart_data');
      localStorage.removeItem('portfolio_chart_timestamp');
      localStorage.removeItem('portfolio_transaction_digest');
      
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
  }, [addTransaction, buyAsset, sellAsset, toast]);

  return {
    handleSwapDirection,
    executeTrade
  };
};
