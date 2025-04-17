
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
        
        // Primeiro venda o crypto de origem
        sellAsset(selectedCrypto, amount, price);
        console.log(`Sold ${amount} ${selectedCrypto} at $${price}`);
        
        // Calcule a quantidade a comprar
        const amountToBuy = valueToSwap / targetPrice;
        
        // Em seguida, compre o crypto de destino
        buyAsset(targetCrypto, targetCryptoName, amountToBuy, targetPrice);
        console.log(`Bought ${amountToBuy} ${targetCrypto} at $${targetPrice}`);
        
        // Adicione à história de transações
        addTransaction({
          type: 'swap',
          symbol: selectedCrypto,
          targetSymbol: targetCrypto,
          amount: amount,
          price: price,
          timestamp: new Date()
        });
        
        toast({
          title: "Swap Successful",
          description: `Successfully swapped ${amount} ${selectedCrypto} to ${amountToBuy.toFixed(6)} ${targetCrypto}`,
        });
      } else if (tradeType === "buy") {
        const cryptoName = getCryptoName(selectedCrypto);
        
        // Execute a compra
        buyAsset(selectedCrypto, cryptoName, amount, price);
        console.log(`Bought ${amount} ${selectedCrypto} at $${price}`);
        
        // Adicione à história de transações
        addTransaction({
          type: 'buy',
          symbol: selectedCrypto,
          amount: amount,
          price: price,
          timestamp: new Date()
        });
        
        toast({
          title: "Purchase Successful",
          description: `Successfully bought ${amount} ${selectedCrypto}`,
        });
      } else if (tradeType === "sell") {
        // Execute a venda
        sellAsset(selectedCrypto, amount, price);
        console.log(`Sold ${amount} ${selectedCrypto} at $${price}`);
        
        // Adicione à história de transações
        addTransaction({
          type: 'sell',
          symbol: selectedCrypto,
          amount: amount,
          price: price,
          timestamp: new Date()
        });
        
        toast({
          title: "Sale Successful",
          description: `Successfully sold ${amount} ${selectedCrypto}`,
        });
      }
      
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
