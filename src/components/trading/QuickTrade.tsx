
import { QuickTradeContent } from "./quick-trade/QuickTradeContent";
import { useTransactionHistory } from "./TransactionHistory";

export const QuickTrade = () => {
  const { transactions } = useTransactionHistory();
  
  return <QuickTradeContent transactions={transactions} />;
};
