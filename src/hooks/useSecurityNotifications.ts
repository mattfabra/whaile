import { useEffect } from 'react';
import { useNotifications } from '@/contexts/NotificationsContext';

export const useSecurityNotifications = () => {
  const { sendNotification } = useNotifications();

  useEffect(() => {
    // Listen for security events
    const handleSuspiciousActivity = (event: CustomEvent) => {
      const { activity } = event.detail;
      sendNotification({
        type: 'security',
        title: '⚠️ Security Alert',
        message: `Suspicious activity detected: ${activity.description}`,
        action: {
          label: 'Review',
          url: '/security',
        },
      });
    };

    const handleLoginAttempt = (event: CustomEvent) => {
      const { location, device } = event.detail;
      sendNotification({
        type: 'security',
        title: 'New Login Detected',
        message: `Login from ${location} on ${device}`,
        action: {
          label: 'Review Activity',
          url: '/security',
        },
      });
    };

    const handlePasswordChange = () => {
      sendNotification({
        type: 'security',
        title: 'Password Changed',
        message: 'Your password has been successfully changed',
      });
    };

    const handleWalletConnection = (event: CustomEvent) => {
      const { wallet } = event.detail;
      sendNotification({
        type: 'security',
        title: 'Wallet Connected',
        message: `${wallet} has been connected to your account`,
      });
    };

    window.addEventListener('suspicious-activity' as any, handleSuspiciousActivity);
    window.addEventListener('login-attempt' as any, handleLoginAttempt);
    window.addEventListener('password-change' as any, handlePasswordChange);
    window.addEventListener('wallet-connected' as any, handleWalletConnection);

    return () => {
      window.removeEventListener('suspicious-activity' as any, handleSuspiciousActivity);
      window.removeEventListener('login-attempt' as any, handleLoginAttempt);
      window.removeEventListener('password-change' as any, handlePasswordChange);
      window.removeEventListener('wallet-connected' as any, handleWalletConnection);
    };
  }, [sendNotification]);
};
