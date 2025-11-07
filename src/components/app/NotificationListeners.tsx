import { useTransactionNotifications } from '@/hooks/useTransactionNotifications';
import { useGovernanceNotifications } from '@/hooks/useGovernanceNotifications';
import { useSecurityNotifications } from '@/hooks/useSecurityNotifications';

export const NotificationListeners = () => {
  useTransactionNotifications();
  useGovernanceNotifications();
  useSecurityNotifications();
  
  return null;
};
