/**
 * useAlfredOperationExecutor
 * 
 * Executes real on-chain operations when Alfred confirmation modal is confirmed.
 * Currently supports: swap (via Jupiter V6)
 * Future: staking, farming, lending, borrowing
 */

import { useCallback, useState } from 'react';
import { jupiterService } from '@/services/solana/jupiterService';
import { signVersionedTransaction } from '@/services/solana/signTransaction';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useWallets } from '@privy-io/react-auth';
import { supabase } from '@/integrations/supabase/client';
import { VersionedTransaction, SystemProgram, PublicKey, Transaction, Connection } from '@solana/web3.js';
import { ConfirmationData } from '@/hooks/useAlfredChat';

const WHAILE_FEE_WALLET = 'remqXNDbFcFy8J69szpv38jYCg6QHfyUXf3cFRuBG9M';
const WHAILE_FEE_RATE = 0.001; // 0.1%

export interface ExecutionResult {
  success: boolean;
  txSignature?: string;
  error?: string;
  actualOutput?: number;
  outputSymbol?: string;
}

export function useAlfredOperationExecutor() {
  const [isExecuting, setIsExecuting] = useState(false);
  const { address } = useUnifiedWallet();
  const { wallets } = useWallets();

  const executeSwap = useCallback(async (data: ConfirmationData): Promise<ExecutionResult> => {
    if (!address) {
      return { success: false, error: 'Carteira não conectada' };
    }

    const fromToken = data.fromToken || data.details?.de?.split(' ').pop() || data.details?.from?.split(' ').pop();
    const toToken = data.toToken || data.details?.para?.split(' ').pop() || data.details?.to?.split(' ').pop();
    
    // Extract amount from details or data
    let amount = data.amount;
    if (!amount && data.details) {
      const deVal = data.details.de || data.details.from || data.details.enviado || '';
      const numMatch = deVal.match(/[\d.,]+/);
      if (numMatch) {
        amount = parseFloat(numMatch[0].replace(',', '.'));
      }
    }

    if (!fromToken || !toToken || !amount || amount <= 0) {
      return { success: false, error: 'Dados insuficientes para executar o swap. Informe origem, destino e valor.' };
    }

    console.log(`🐋 [AlfredExecutor] Swap: ${amount} ${fromToken} → ${toToken}`);

    // 1. Get fresh quote from Jupiter
    const quote = await jupiterService.getQuote(fromToken, toToken, amount);
    if (!quote || !quote.rawQuote) {
      return { success: false, error: `Não foi possível obter cotação para ${fromToken} → ${toToken}` };
    }

    console.log(`🐋 [AlfredExecutor] Quote: ${quote.inputAmount} ${fromToken} → ${quote.outputAmount} ${toToken}`);

    // 2. Sign and execute
    const signTransaction = async (tx: VersionedTransaction): Promise<VersionedTransaction> => {
      return await signVersionedTransaction(tx, wallets as any[]);
    };

    const result = await jupiterService.executeSwap(quote.rawQuote, address, signTransaction);

    if (!result.success) {
      return { success: false, error: result.error || 'Transação falhou' };
    }

    console.log(`✅ [AlfredExecutor] Swap confirmed: ${result.txSignature}`);

    // 3. Whaile fee (best-effort)
    try {
      const feeAmount = amount * WHAILE_FEE_RATE;
      if (feeAmount > 0.000001) {
        // Record fee in DB
        const { data: { user: supaUser } } = await supabase.auth.getUser();
        if (supaUser) {
          await supabase.from('whaile_fees').insert({
            wallet_address: address,
            feature: 'alfred_swap',
            fee_amount: feeAmount,
            fee_token: fromToken.toUpperCase(),
            tx_hash: result.txSignature || null,
          });
        }
      }
    } catch (feeErr) {
      console.warn('[AlfredExecutor] Fee recording failed (non-blocking):', feeErr);
    }

    // 4. Save transaction to Supabase
    try {
      const { data: { user: supaUser } } = await supabase.auth.getUser();
      if (supaUser) {
        await supabase.from('transactions').insert({
          user_id: supaUser.id,
          transaction_type: 'swap' as const,
          from_asset: fromToken.toUpperCase(),
          to_asset: toToken.toUpperCase(),
          from_amount: quote.inputAmount,
          to_amount: quote.outputAmount,
          tx_hash: result.txSignature || null,
          status: 'confirmed' as const,
          metadata: {
            source: 'alfred_chat',
            priceImpact: quote.priceImpact,
            fee: quote.fee,
            route: quote.route,
          },
        });
      }
    } catch (dbErr) {
      console.warn('[AlfredExecutor] DB save failed (non-blocking):', dbErr);
    }

    // 5. Dispatch portfolio update
    window.dispatchEvent(new CustomEvent('portfolio-updated', {
      detail: {
        timestamp: Date.now(),
        source: 'alfred-swap',
        fromCrypto: fromToken.toUpperCase(),
        toCrypto: toToken.toUpperCase(),
        fromAmount: quote.inputAmount,
        toAmount: quote.outputAmount,
      }
    }));

    return {
      success: true,
      txSignature: result.txSignature,
      actualOutput: quote.outputAmount,
      outputSymbol: toToken.toUpperCase(),
    };
  }, [address, wallets]);

  const execute = useCallback(async (data: ConfirmationData): Promise<ExecutionResult> => {
    if (isExecuting) {
      return { success: false, error: 'Operação já em andamento' };
    }

    setIsExecuting(true);

    try {
      switch (data.operation) {
        case 'swap':
          return await executeSwap(data);

        case 'staking':
        case 'farming':
        case 'liquidez':
        case 'renda_real':
        case 'emprestar':
        case 'pegar_emprestado':
          // TODO: Integrate real execution for these operations
          return { success: false, error: `Operação "${data.operation}" ainda não está disponível via Alfred. Use a tela dedicada.` };

        default:
          return { success: false, error: `Operação desconhecida: ${data.operation}` };
      }
    } catch (err: any) {
      console.error('[AlfredExecutor] Unexpected error:', err);
      if (err.message?.includes('User rejected')) {
        return { success: false, error: 'Transação cancelada pelo usuário' };
      }
      return { success: false, error: 'Erro inesperado. Tente novamente.' };
    } finally {
      setIsExecuting(false);
    }
  }, [isExecuting, executeSwap]);

  return { execute, isExecuting };
}
