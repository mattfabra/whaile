
import { useWallet } from "@/contexts/WalletContext";
import { Card } from "@/components/ui/card";
import { ArrowDown, ArrowUp, RefreshCcw } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export interface Transaction {
  type: 'buy' | 'sell' | 'swap';
  symbol: string;
  targetSymbol?: string;
  amount: number;
  price: number;
  timestamp: Date;
}

export const useTransactionHistory = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  const addTransaction = (transaction: Omit<Transaction, 'timestamp'>) => {
    setTransactions(prev => [
      {
        ...transaction,
        timestamp: new Date(),
      },
      ...prev
    ]);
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
        {recentTransactions.map((tx, index) => (
          <TransactionItem key={index} transaction={tx} />
        ))}
      </div>
    </Card>
  );
};

const TransactionItem: React.FC<{ transaction: Transaction }> = ({ transaction }) => {
  const getIcon = () => {
    switch (transaction.type) {
      case 'buy':
        return <ArrowDown className="h-4 w-4 text-green-500" />;
      case 'sell':
        return <ArrowUp className="h-4 w-4 text-red-500" />;
      case 'swap':
        return <RefreshCcw className="h-4 w-4 text-blue-500" />;
    }
  };
  
  const getLabel = () => {
    switch (transaction.type) {
      case 'buy':
        return `Bought ${transaction.amount} ${transaction.symbol}`;
      case 'sell':
        return `Sold ${transaction.amount} ${transaction.symbol}`;
      case 'swap':
        return `Swapped ${transaction.amount} ${transaction.symbol} to ${transaction.targetSymbol}`;
    }
  };
  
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
        <div className="text-sm">${(transaction.amount * transaction.price).toLocaleString()}</div>
        <div className="text-xs text-muted-foreground">${transaction.price.toLocaleString()}/unit</div>
      </div>
    </div>
  );
};

const AllTransactions: React.FC<{ transactions: Transaction[] }> = ({ transactions }) => {
  return (
    <div className="space-y-3 p-2">
      {transactions.map((tx, index) => (
        <TransactionItem key={index} transaction={tx} />
      ))}
    </div>
  );
};
