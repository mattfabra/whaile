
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

  // Helper for Brazilian number formatting
  const formatBrazilianCurrency = (value: number): string => {
    return value.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).replace('R$', '$');
  };

  // Helper for formatting crypto amounts
  const formatCryptoAmount = (amount: number): string => {
    return amount.toLocaleString('pt-BR', {
      minimumFractionDigits: 6,
      maximumFractionDigits: 8
    });
  };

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
        // Improved direct swap implementation
        
        // Get target price with consistent precision from the DOM or API
        const targetPriceEl = document.querySelector(`[data-crypto-symbol="${targetCrypto}"][data-crypto-price]`);
        
        // Get target price from DOM or use provided price as fallback
        let targetPrice = formattedPrice;
        if (targetPriceEl && targetPriceEl.getAttribute('data-crypto-price')) {
          targetPrice = parseFloat(targetPriceEl.getAttribute('data-crypto-price') || '0');
        }
        targetPrice = parseFloat(targetPrice.toFixed(8));
        
        // Calculate USD value from source asset
        const valueToSwap = parseFloat((formattedAmount * formattedPrice).toFixed(8));
        
        // Calculate target amount with precise USD value
        const amountToBuy = parseFloat((valueToSwap / targetPrice).toFixed(8));
        
        // Get target crypto name
        const targetCryptoName = getCryptoName(targetCrypto);
        
        console.log(`SWAP DETAILS: ${formattedAmount} ${selectedCrypto} ($${valueToSwap}) -> ${amountToBuy} ${targetCrypto} (rate: ${targetPrice})`);
        
        // First sell the source crypto with formatted values
        let sellSuccess = false;
        try {
          sellAsset(selectedCrypto, formattedAmount, formattedPrice);
          sellSuccess = true;
          console.log(`Successfully sold ${formattedAmount} ${selectedCrypto}`);
          
          // Force clear cache to ensure asset is removed from state
          await clearChartCache();
          
        } catch (error) {
          console.error("Error selling asset:", error);
          toast({
            title: "Swap Falhou",
            description: error instanceof Error ? error.message : "Erro ao vender ativo",
            variant: "destructive"
          });
          return false;
        }
        
        // Only proceed with buy if sell was successful
        if (sellSuccess) {
          // Add a small delay to ensure the state is updated
          await new Promise(resolve => setTimeout(resolve, 100));
          
          // Then buy the target crypto with calculated values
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
            title: "Swap realizado com sucesso",
            description: `Trocou ${formatCryptoAmount(formattedAmount)} ${selectedCrypto} por ${formatCryptoAmount(amountToBuy)} ${targetCrypto}`,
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
          title: "Compra realizada com sucesso",
          description: `Comprou ${formatCryptoAmount(formattedAmount)} ${selectedCrypto}`,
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
          title: "Venda realizada com sucesso",
          description: `Vendeu ${formatCryptoAmount(formattedAmount)} ${selectedCrypto}`,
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
        title: "Transação Falhou",
        description: error instanceof Error ? error.message : "Ocorreu um erro desconhecido",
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
