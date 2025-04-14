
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
      if (tradeType === "swap" && targetCrypto) {
        // Handle swap logic
        const targetPrice = price;
        sellAsset(selectedCrypto, amount, price);
        const valueToSwap = amount * price;
        const amountToBuy = valueToSwap / targetPrice;
        const targetCryptoName = getCryptoName(targetCrypto);
        
        buyAsset(targetCrypto, targetCryptoName, amountToBuy, targetPrice);
        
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
        buyAsset(selectedCrypto, cryptoName, amount, price);
        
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
        sellAsset(selectedCrypto, amount, price);
        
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
      
      return true;
    } catch (error) {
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
