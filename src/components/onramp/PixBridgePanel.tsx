import React from 'react';
import { Construction } from 'lucide-react';

/**
 * Pix on/off-ramp (Bridge) fica oculto até a homologação de produção.
 * Não exibe sandbox, QR de teste nem MoonPay de teste.
 */
export const PixBridgePanel: React.FC<{ walletAddress?: string | null; mode?: 'onramp' | 'offramp' }> = () => {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-white/10 bg-muted/30 px-4 py-8 text-center">
      <Construction className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">Sendo implementado</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          O Pix em reais ainda não está disponível. Enquanto isso, use depósito ou envio de cripto na rede Solana.
        </p>
      </div>
    </div>
  );
};
