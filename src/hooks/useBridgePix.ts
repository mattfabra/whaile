import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface BridgeStatus {
  configured: boolean;
  environment?: string;
  hasCustomer?: boolean;
  kycStatus?: string | null;
  tosStatus?: string | null;
  kycLink?: string | null;
  tosLink?: string | null;
}

async function call<T = any>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('bridge-pix', { body });
  if (error) {
    let msg = error.message;
    try { msg = (await (error as any).context?.json())?.error || msg; } catch { /* noop */ }
    throw new Error(typeof msg === 'string' ? msg : 'Erro no Pix');
  }
  if (data?.error) throw new Error(typeof data.error === 'string' ? data.error : 'Dados inválidos');
  return data as T;
}

export function useBridgePix() {
  return {
    status: useCallback(() => call<BridgeStatus>({ action: 'status' }), []),
    startKyc: useCallback((fullName: string, email: string) => call({ action: 'kyc_start', fullName, email }), []),
    createOnramp: useCallback(
      (amountBrl: number, walletAddress: string) => call({ action: 'onramp', amountBrl, walletAddress }),
      [],
    ),
    createOfframp: useCallback(
      (p: { amountUsdc: number; walletAddress: string; pixKey: string; ownerName: string }) => call({ action: 'offramp', ...p }),
      [],
    ),
    transferStatus: useCallback((transferId: string) => call({ action: 'transfer_status', transferId }), []),
  };
}
