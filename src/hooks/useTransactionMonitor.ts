import { useState, useCallback } from 'react';
import { PendingTransaction } from '@/components/dex/TransactionMonitor';

export const useTransactionMonitor = () => {
  const [transactions, setTransactions] = useState<PendingTransaction[]>([]);

  const addTransaction = useCallback((tx: Omit<PendingTransaction, 'timestamp'>) => {
    const newTx: PendingTransaction = {
      ...tx,
      timestamp: Date.now()
    };
    
    setTransactions(prev => [newTx, ...prev]);
    
    // Return a function to update this specific transaction
    return (updates: Partial<PendingTransaction>) => {
      setTransactions(prev =>
        prev.map(t => t.hash === newTx.hash ? { ...t, ...updates } : t)
      );
    };
  }, []);

  const removeTransaction = useCallback((hash: string) => {
    setTransactions(prev => prev.filter(tx => tx.hash !== hash));
  }, []);

  const updateTransaction = useCallback((
    hash: string,
    updates: Partial<PendingTransaction>
  ) => {
    setTransactions(prev =>
      prev.map(tx => tx.hash === hash ? { ...tx, ...updates } : tx)
    );
  }, []);

  const clearCompleted = useCallback(() => {
    setTransactions(prev =>
      prev.filter(tx => tx.status === 'pending')
    );
  }, []);

  return {
    transactions,
    addTransaction,
    removeTransaction,
    updateTransaction,
    clearCompleted
  };
};
