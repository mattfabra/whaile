
import { QuickTradeContent } from "./quick-trade/QuickTradeContent";
import { useTransactionHistory } from "./TransactionHistory";
import ErrorBoundary from "../ErrorBoundary";

export const QuickTrade = () => {
  const { transactions } = useTransactionHistory();
  
  return (
    <ErrorBoundary>
      <QuickTradeContent transactions={transactions} />
    </ErrorBoundary>
  );
};
