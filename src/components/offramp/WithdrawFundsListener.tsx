import React, { useEffect, useState } from 'react';
import { WithdrawFundsModal } from './WithdrawFundsModal';
import type { OfframpToken } from '@/hooks/useMoonPayOfframp';

/**
 * Escuta o evento global "whaile:withdraw" (disparado pelo Alfred) e abre a
 * tela de saque em reais de qualquer página.
 */
export const WithdrawFundsListener: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState<OfframpToken>('SOL');

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent).detail as { token?: string } | undefined;
      const t = String(detail?.token ?? 'SOL').toUpperCase();
      setToken(t === 'USDC' ? 'USDC' : t === 'USDT' ? 'USDT' : 'SOL');
      setOpen(true);
    };
    window.addEventListener('whaile:withdraw', handler as EventListener);
    return () => window.removeEventListener('whaile:withdraw', handler as EventListener);
  }, []);

  return <WithdrawFundsModal open={open} onOpenChange={setOpen} defaultToken={token} />;
};
