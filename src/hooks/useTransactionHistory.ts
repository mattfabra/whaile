import { useState } from "react";
import { EtherscanService, Transaction } from "@/services/etherscan/etherscanService";

export function useTransactionHistory(address: string, networkKey: string) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTransactions = async () => {
    if (!address) return;

    setLoading(true);
    setError(null);

    try {
      const txs = await EtherscanService.getTransactionHistory(address, networkKey);
      setTransactions(txs);
    } catch (err: any) {
      setError(err.message || "Failed to fetch transactions");
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  return {
    transactions,
    loading,
    error,
    fetchTransactions,
  };
}
