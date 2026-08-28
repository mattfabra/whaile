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
        toast.error('Conecte sua carteira primeiro');
        return;
      }

      setIsOpening(true);
      try {
        const { data: config, error: configError } = await supabase.functions.invoke('moonpay-offramp', {
          body: { action: 'config' },
        });
        if (configError || !config?.configured) {
          toast.error('Saque em reais ainda não está configurado. Fale com o suporte.');
          return;
        }

        const moonPay = await loadMoonPay();
        if (!moonPay) {
          toast.error('Não foi possível carregar o MoonPay');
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
                throw new Error('Dados de depósito inválidos');
              }

              toast.info('Confirme o envio na sua carteira para concluir o saque.');

              const signer = (tx: any) => signLegacyTx(tx, walletAddress);
              const result =
                token === 'SOL'
                  ? await sendSolTransfer(walletAddress, depositAddress, cryptoAmount, signer)
                  : await sendSplTransfer(walletAddress, depositAddress, MINTS[token], cryptoAmount, signer);

              if (!result.success || !result.signature) {
                toast.error(result.error || 'Não foi possível enviar o valor para a MoonPay');
                throw new Error(result.error || 'Falha no envio');
              }

              toast.success('Envio confirmado. A MoonPay vai depositar os reais na sua conta.');
              return { depositId: result.signature };
            },
          },
        } as any);

        if (!widget) {
          toast.error('Não foi possível abrir o MoonPay');
          return;
        }

        // Assinatura obrigatória: usamos refundWalletAddress (dado sensível).
        const urlForSignature = widget.generateUrlForSigning();
        const { data: signed, error: signError } = await supabase.functions.invoke('moonpay-offramp', {
          body: { action: 'sign', url: urlForSignature },
        });
        if (signError || !signed?.signature) {
          toast.error('Não foi possível autorizar o saque agora. Tente novamente.');
          return;
        }
        widget.updateSignature(signed.signature);

        widget.show();
      } catch (err: any) {
        console.error('[MoonPay offramp] error', err);
        toast.error(err?.message || 'Erro ao abrir o saque em reais');
      } finally {
        setIsOpening(false);
      }
    },
    [walletAddress, signLegacyTx],
  );

  return { start, isOpening };
}
