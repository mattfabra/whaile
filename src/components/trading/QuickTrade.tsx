
import { QuickTradeContent } from "./quick-trade/QuickTradeContent";
import { useTransactionHistory } from "./TransactionHistory";
import ErrorBoundary from "../ErrorBoundary";
import { useWallet } from "@/contexts/WalletContext";

export const QuickTrade = () => {
  const { transactions } = useTransactionHistory();
  const { assets } = useWallet();
  
  return (
    <ErrorBoundary>
      <QuickTradeContent 
        transactions={transactions}
        assets={assets} // Pass assets for better synchronization
      />
    </ErrorBoundary>
  );
};
