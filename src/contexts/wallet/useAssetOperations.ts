
import { useState, useEffect } from 'react';
import { Asset } from '@/types/wallet';
import { useToast } from "@/hooks/use-toast";
import { Transaction, useTransactionHistory } from '@/components/trading/TransactionHistory';

export const useAssetOperations = (
  initialAssets: Asset[],
  initialBalance: number
) => {
  const [assets, setAssets] = useState<Asset[]>(initialAssets);
  const [balance, setBalance] = useState(initialBalance);
  const { toast } = useToast();
  const { transactions, addTransaction } = useTransactionHistory();

  const addFunds = (amount: number) => {
    setBalance(prev => prev + amount);
    toast({
      title: "Fundos Adicionados",
      description: `$${amount.toLocaleString()} foram adicionados à sua carteira`,
    });
  };

  const buyAsset = (symbol: string, name: string, amount: number, price: number) => {
    const totalCost = amount * price;
    
    if (totalCost > balance) {
      toast({
        title: "Saldo Insuficiente",
        description: "Você não tem saldo suficiente para esta compra",
        variant: "destructive",
      });
      return;
    }
    
    const existingAssetIndex = assets.findIndex(a => a.symbol === symbol);
    
    if (existingAssetIndex >= 0) {
      const newAssets = [...assets];
      newAssets[existingAssetIndex].amount += amount;
      newAssets[existingAssetIndex].value += totalCost;
      setAssets(newAssets);
    } else {
      setAssets([...assets, { symbol, name, amount, value: totalCost }]);
    }
    
    setBalance(prev => prev - totalCost);
    
    // Add transaction to history
    addTransaction({
      type: 'buy',
      symbol,
      amount,
      price
    });
    
    toast({
      title: "Compra Realizada",
      description: `Comprado ${amount} ${symbol} por $${totalCost.toLocaleString()}`,
    });
  };

  const sellAsset = (symbol: string, amount: number, price: number) => {
    const assetIndex = assets.findIndex(a => a.symbol === symbol);
    
    if (assetIndex < 0) {
      toast({
        title: "Ativo não encontrado",
        description: `Você não possui ${symbol} em sua carteira`,
        variant: "destructive",
      });
      return;
    }
    
    const asset = assets[assetIndex];
    
    if (asset.amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você possui apenas ${asset.amount} ${symbol}`,
        variant: "destructive",
      });
      return;
    }
    
    const totalValue = amount * price;
    const newAssets = [...assets];
    
    if (asset.amount === amount) {
      newAssets.splice(assetIndex, 1);
    } else {
      const valuePerUnit = asset.value / asset.amount;
      newAssets[assetIndex].amount -= amount;
      newAssets[assetIndex].value -= amount * valuePerUnit;
    }
    
    setAssets(newAssets);
    setBalance(prev => prev + totalValue);
    
    // Add transaction to history
    addTransaction({
      type: 'sell',
      symbol,
      amount,
      price
    });
    
    toast({
      title: "Venda Realizada",
      description: `Vendido ${amount} ${symbol} por $${totalValue.toLocaleString()}`,
    });
  };

  return {
    assets,
    setAssets,
    balance,
    setBalance,
    addFunds,
    buyAsset,
    sellAsset,
    transactions
  };
};
