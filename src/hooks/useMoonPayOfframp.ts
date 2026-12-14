/**
 * useMoonPayOfframp — saque em reais (off-ramp) via MoonPay Sell.
 *
 * O widget da MoonPay cuida do KYC, cotação e pagamento em BRL (Pix/banco).
 * O envio do cripto para a carteira de depósito da MoonPay é assinado
 * localmente pela carteira Privy do usuário (custódia do usuário preservada).
 */

import { useCallback, useState } from 'react';
import { loadMoonPay } from '@moonpay/moonpay-js';
import { supabase } from '@/integrations/supabase/client';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { sendSolTransfer, sendSplTransfer } from '@/services/solana/solanaTransferService';
import { toast } from 'sonner';
import { uiT } from '@/lib/i18n/messages';

export type OfframpToken = 'SOL' | 'USDC' | 'USDT';

const MOONPAY_CURRENCY: Record<OfframpToken, string> = {
  SOL: 'sol',
  USDC: 'usdc_sol',
  USDT: 'usdt_sol',
};

const MINTS: Record<Exclude<OfframpToken, 'SOL'>, string> = {
  USDC: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  USDT: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
};

interface StartOptions {
  token?: OfframpToken;
  /** Quantidade de cripto a vender (opcional — usuário pode definir na MoonPay) */
  amount?: number;
}

export function useMoonPayOfframp() {
  const { walletAddress } = useUnifiedWallet();
  const { signLegacyTx } = useSolanaSign();
  const [isOpening, setIsOpening] = useState(false);

  const start = useCallback(
    async ({ token = 'SOL', amount }: StartOptions = {}) => {
      if (!walletAddress) {
        toast.error(uiT('toast.connectWalletFirst'));
        return;
      }

      setIsOpening(true);
      try {
        const { data: config, error: configError } = await supabase.functions.invoke('moonpay-offramp', {
          body: { action: 'config' },
        });
        if (configError || !config?.configured) {
          toast.error(uiT('moonpay.toast.notConfigured'));
          return;
        }

        const moonPay = await loadMoonPay();
        if (!moonPay) {
          toast.error(uiT('moonpay.toast.loadFail'));
          return;
        }

        const params: Record<string, string> = {
          apiKey: config.apiKey,
          baseCurrencyCode: MOONPAY_CURRENCY[token],
          quoteCurrencyCode: 'brl',
          refundWalletAddress: walletAddress,
        };
        if (amount && amount > 0) params.baseCurrencyAmount = String(amount);

        const widget = moonPay({
          flow: 'sell',
          environment: config.environment === 'production' ? 'production' : 'sandbox',
          variant: 'overlay',
          params: params as any,
          handlers: {
            async onInitiateDeposit(props: any) {
              const depositAddress = props?.depositWalletAddress as string;
              const cryptoAmount = Number(props?.cryptoCurrencyAmount);

              if (!depositAddress || !Number.isFinite(cryptoAmount) || cryptoAmount <= 0) {
                throw new Error(uiT('moonpay.err.invalidDeposit'));
              }

              toast.info(uiT('moonpay.toast.confirmSend'));

              const signer = (tx: any) => signLegacyTx(tx, walletAddress);
              const result =
                token === 'SOL'
                  ? await sendSolTransfer(walletAddress, depositAddress, cryptoAmount, signer)
                  : await sendSplTransfer(walletAddress, depositAddress, MINTS[token], cryptoAmount, signer);

              if (!result.success || !result.signature) {
                toast.error(result.error || uiT('moonpay.toast.sendFail'));
                throw new Error(result.error || uiT('moonpay.err.sendFail'));
              }

              toast.success(uiT('moonpay.toast.sendOk'));
              return { depositId: result.signature };
            },
          },
        } as any);

        if (!widget) {
          toast.error(uiT('moonpay.toast.openFail'));
          return;
        }

        // Assinatura obrigatória: usamos refundWalletAddress (dado sensível).
        const urlForSignature = widget.generateUrlForSigning();
        const { data: signed, error: signError } = await supabase.functions.invoke('moonpay-offramp', {
          body: { action: 'sign', url: urlForSignature },
        });
        if (signError || !signed?.signature) {
          toast.error(uiT('moonpay.toast.authFail'));
          return;
        }
        widget.updateSignature(signed.signature);

        widget.show();
      } catch (err: any) {
        console.error('[MoonPay offramp] error', err);
        toast.error(err?.message || uiT('moonpay.toast.openError'));
      } finally {
        setIsOpening(false);
      }
    },
    [walletAddress, signLegacyTx],
  );

  return { start, isOpening };
}
