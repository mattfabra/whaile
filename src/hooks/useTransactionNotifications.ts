import { useEffect } from 'react';
import { useNotifications } from '@/contexts/NotificationsContext';
import { useWallet } from '@/contexts/WalletContext';

export const useTransactionNotifications = () => {
  const { sendNotification } = useNotifications();
  const { transactions } = useWallet();

  useEffect(() => {
    // Listen for transaction events
    const handleTransactionConfirmed = (event: CustomEvent) => {
      const { transaction } = event.detail;
      sendNotification({
        type: 'transaction',
        title: 'Transaction Confirmed',
        message: `Your ${transaction.type} transaction has been confirmed`,
        action: {
          label: 'View Details',
          url: '/wallet',
        },
      });
    };

    const handleTransactionFailed = (event: CustomEvent) => {
      const { transaction, error } = event.detail;
      sendNotification({
        type: 'transaction',
        title: 'Transaction Failed',
        message: `Your ${transaction.type} transaction failed: ${error}`,
        action: {
          label: 'Try Again',
          url: '/wallet',
        },
      });
    };

    window.addEventListener('transaction-confirmed' as any, handleTransactionConfirmed);
    window.addEventListener('transaction-failed' as any, handleTransactionFailed);

    return () => {
      window.removeEventListener('transaction-confirmed' as any, handleTransactionConfirmed);
      window.removeEventListener('transaction-failed' as any, handleTransactionFailed);
    };
  }, [sendNotification]);

  // Monitor recent transactions for status changes
  useEffect(() => {
    const recentTransactions = transactions.slice(0, 5);
    
    recentTransactions.forEach(tx => {
      if (tx.status === 'completed') {
        sendNotification({
          type: 'transaction',
          title: `Transaction Complete`,
          message: `Your ${tx.type} transaction has been completed successfully`,
        });
      }
    });
  }, [transactions, sendNotification]);
};
