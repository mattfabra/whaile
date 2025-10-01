import { useCallback } from 'react';
import { useSecurityMonitor } from './useSecurityMonitor';

export const useActivityLogger = () => {
  const { logActivity } = useSecurityMonitor();

  const logTransaction = useCallback(async (
    type: 'buy' | 'sell' | 'swap' | 'stake' | 'lend' | 'borrow',
    details: {
      fromAsset?: string;
      toAsset?: string;
      amount: number;
      value: number;
      success: boolean;
    }
  ) => {
    await logActivity(`transaction_${type}`, {
      message: `${type.toUpperCase()} transaction ${details.success ? 'completed' : 'failed'}`,
      ...details
    });
  }, [logActivity]);

  const logAuthentication = useCallback(async (
    type: 'login' | 'logout' | 'signup' | 'password_reset',
    success: boolean,
    details?: Record<string, any>
  ) => {
    await logActivity(`auth_${type}`, {
      message: `${type.toUpperCase()} ${success ? 'successful' : 'failed'}`,
      success,
      ...details
    });
  }, [logActivity]);

  const logSecurityEvent = useCallback(async (
    type: 'suspicious_activity' | 'failed_login' | 'device_change' | 'ip_change' | '2fa_enabled' | '2fa_disabled',
    details: Record<string, any>
  ) => {
    await logActivity(`security_${type}`, {
      message: `Security event: ${type.replace(/_/g, ' ')}`,
      ...details
    });
  }, [logActivity]);

  const logKYCEvent = useCallback(async (
    type: 'verification_started' | 'verification_completed' | 'verification_failed' | 'level_upgraded',
    details: Record<string, any>
  ) => {
    await logActivity(`kyc_${type}`, {
      message: `KYC ${type.replace(/_/g, ' ')}`,
      ...details
    });
  }, [logActivity]);

  const logWalletEvent = useCallback(async (
    type: 'connected' | 'disconnected' | 'verified' | 'changed',
    details: Record<string, any>
  ) => {
    await logActivity(`wallet_${type}`, {
      message: `Wallet ${type}`,
      ...details
    });
  }, [logActivity]);

  return {
    logTransaction,
    logAuthentication,
    logSecurityEvent,
    logKYCEvent,
    logWalletEvent,
  };
};
