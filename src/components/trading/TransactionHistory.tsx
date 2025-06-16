
import { useWallet } from "@/contexts/WalletContext";
import { Card } from "@/components/ui/card";
import { ArrowDown, ArrowUp, RefreshCcw } from "lucide-react";
import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { loadTransactions, saveTransactions } from "@/services/crypto/portfolioService";
import { Transaction } from "@/types/wallet";

export const useTransactionHistory = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  // Load transactions from localStorage on component mount
  useEffect(() => {
    const storedTransactions = loadTransactions();
    if (storedTransactions.length > 0) {
      setTransactions(storedTransactions);
    }
  }, []);
  
  // Add a listener for swap transactions
  useEffect(() => {
    const handleSwapTransaction = (event: Event) => {
      if (event instanceof CustomEvent && event.detail) {
        const swapTransaction = event.detail;
        
        // Add the new swap transaction to the list
        const newTransaction: Transaction = {
          id: Date.now().toString(),
          type: "buy", // Map swap to buy for compatibility
          symbol: swapTransaction.symbol || swapTransaction.targetSymbol || '',
          amount: swapTransaction.amount,
          asset: swapTransaction.symbol || swapTransaction.targetSymbol || '',
          price: swapTransaction.price,
          timestamp: new Date(swapTransaction.timestamp),
          status: 'completed'
        };
        
        const updatedTransactions = [newTransaction, ...transactions];
        setTransactions(updatedTransactions);
        
        // Save to localStorage
        saveTransactions(updatedTransactions);
        
        console.log("Swap transaction recorded:", newTransaction);
      }
    };
    
    window.addEventListener('swap-transaction', handleSwapTransaction);
    return () => window.removeEventListener('swap-transaction', handleSwapTransaction);
  }, [transactions]);
  
  const addTransaction = (transaction: Omit<Transaction, 'timestamp' | 'id' | 'status'>) => {
    const newTransaction: Transaction = {
      ...transaction,
      id: Date.now().toString(),
      timestamp: new Date(),
      status: 'completed'
    };
    
    const updatedTransactions = [newTransaction, ...transactions];
    setTransactions(updatedTransactions);
    
    // Save to localStorage
    saveTransactions(updatedTransactions);
  };
  
  return {
    transactions,
    addTransaction
  };
};

interface TransactionHistoryProps {
  transactions: Transaction[];
}

export const TransactionHistory: React.FC<TransactionHistoryProps> = ({ transactions }) => {
  const recentTransactions = transactions.slice(0, 5);
  
  if (transactions.length === 0) {
    return (
      <Card className="p-4">
        <h3 className="text-lg font-semibold mb-2">Recent Transactions</h3>
        <p className="text-muted-foreground text-sm text-center py-4">No transactions yet</p>
      </Card>
    );
  }
  
  return (
    <Card className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Recent Transactions</h3>
        <Dialog>
          <DialogTrigger asChild>
            <button className="text-xs text-primary hover:underline">View All</button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Transaction History</DialogTitle>
            </DialogHeader>
            <div className="max-h-[60vh] overflow-y-auto">
              <AllTransactions transactions={transactions} />
            </div>
          </DialogContent>
        </Dialog>
      </div>
      
      <div className="space-y-2">
        {recentTransactions.map((tx) => (
          <TransactionItem key={tx.id} transaction={tx} />
        ))}
      </div>
    </Card>
  );
};

const TransactionItem: React.FC<{ transaction: Transaction }> = ({ transaction }) => {
  const getIcon = () => {
    switch (transaction.type) {
      case 'buy':
      case 'deposit':
        return <ArrowDown className="h-4 w-4 text-green-500" />;
      case 'sell':
      case 'withdrawal':
        return <ArrowUp className="h-4 w-4 text-red-500" />;
      case 'stake':
      case 'unstake':
        return <RefreshCcw className="h-4 w-4 text-blue-500" />;
      default:
        return <RefreshCcw className="h-4 w-4 text-blue-500" />;
    }
  };
  
  const getLabel = () => {
    switch (transaction.type) {
      case 'buy':
        return `Bought ${transaction.amount} ${transaction.symbol}`;
      case 'sell':
        return `Sold ${transaction.amount} ${transaction.symbol}`;
      case 'deposit':
        return `Deposited ${transaction.amount} ${transaction.symbol}`;
      case 'withdrawal':
        return `Withdrew ${transaction.amount} ${transaction.symbol}`;
      case 'stake':
        return `Staked ${transaction.amount} ${transaction.symbol}`;
      case 'unstake':
        return `Unstaked ${transaction.amount} ${transaction.symbol}`;
      default:
        return `${transaction.type} ${transaction.amount} ${transaction.symbol}`;
    }
  };
  
  const price = transaction.price || 1;
  
  return (
    <div className="flex justify-between items-center p-2 border rounded-md">
      <div className="flex items-center gap-2">
        {getIcon()}
        <div>
          <div className="text-sm font-medium">{getLabel()}</div>
          <div className="text-xs text-muted-foreground">
            {transaction.timestamp.toLocaleString()}
          </div>
        </div>
      </div>
      <div className="text-right">
        <div className="text-sm">${(transaction.amount * price).toLocaleString()}</div>
        <div className="text-xs text-muted-foreground">${price.toLocaleString()}/unit</div>
      </div>
    </div>
  );
};

const AllTransactions: React.FC<{ transactions: Transaction[] }> = ({ transactions }) => {
  return (
    <div className="space-y-3 p-2">
      {transactions.map((tx) => (
        <TransactionItem key={tx.id} transaction={tx} />
      ))}
    </div>
  );
};
