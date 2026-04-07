/**
 * useAlfredOperationExecutor
 * 
 * Executes real on-chain operations when Alfred confirmation modal is confirmed.
 * Supports: swap, staking, farming, liquidez, renda_real, emprestar, pegar_emprestado
 */

import { useCallback, useState } from 'react';
import { jupiterService } from '@/services/solana/jupiterService';
import { signVersionedTransaction } from '@/services/solana/signTransaction';
import { classicStaking } from '@/services/solana/classicStaking';
import { jitoStaking } from '@/services/solana/jitoStaking';
import { addLiquidity, type PoolKey } from '@/services/solana/meteoraFarming';
import { addLiquidityToPool, type LiquidityPoolKey } from '@/services/solana/meteoraLiquidity';
import { buildKaminoDepositTx, sendKaminoTransaction } from '@/services/solana/kaminoLending';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useWallets } from '@privy-io/react-auth';
import { supabase } from '@/integrations/supabase/client';
import { VersionedTransaction, Transaction, Connection, PublicKey } from '@solana/web3.js';
import { ConfirmationData } from '@/hooks/useAlfredChat';

const WHAILE_FEE_WALLET = 'remqXNDbFcFy8J69szpv38jYCg6QHfyUXf3cFRuBG9M';
const WHAILE_FEE_RATE = 0.001; // 0.1%
const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

export interface ExecutionResult {
  success: boolean;
  txSignature?: string;
  error?: string;
  actualOutput?: number;
  outputSymbol?: string;
}

// Helper to extract numeric amount from confirmation data
function extractAmount(data: ConfirmationData): number {
  if (data.amount && data.amount > 0) return data.amount;
  if (data.details) {
    const fields = [
      data.details.fromAmount, data.details.de, data.details.from, 
      data.details.enviado, data.details.valor, data.details.amount, 
      data.details.quantidade, data.details.depositado, data.details.investido,
    ];
    for (const val of fields) {
      if (val) {
        const numMatch = String(val).match(/[\d.,]+/);
        if (numMatch) return parseFloat(numMatch[0].replace(',', '.'));
      }
    }
  }
  return 0;
}

// Helper to create a legacy Transaction signer from Privy wallets
function createLegacyTransactionSigner(wallets: any[]): (tx: Transaction) => Promise<Transaction> {
  return async (tx: Transaction): Promise<Transaction> => {
    // Privy embedded wallet
    const privyWallet = wallets?.find(
      (w: any) => w.walletClientType === 'privy' && w.address && !w.address.startsWith('0x')
    );
    if (privyWallet) {
      console.log('[Sign] Signing legacy tx via Privy embedded wallet');
      const provider = await (privyWallet as any).getProvider();
      if (provider?.signTransaction) return await provider.signTransaction(tx);
      if ((privyWallet as any).signTransaction) return await (privyWallet as any).signTransaction(tx);
    }
    // External wallet fallback
    const externalProvider = (window as any).solana;
    if (externalProvider?.signTransaction) {
      console.log('[Sign] Signing legacy tx via external wallet');
      return await externalProvider.signTransaction(tx);
    }
    throw new Error('Nenhuma carteira disponível para assinatura');
  };
}

export function useAlfredOperationExecutor() {
  const [isExecuting, setIsExecuting] = useState(false);
  const { address } = useUnifiedWallet();
  const { wallets } = useWallets();

  // ─── SWAP ───
  const executeSwap = useCallback(async (data: ConfirmationData): Promise<ExecutionResult> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };

    console.log(`🔍 [AlfredExecutor] Raw confirmation data:`, JSON.stringify(data, null, 2));

    // Robust extraction of fromToken, toToken, amount
    // Try root fields first, then details with various key names
    const d = data.details || {};
    
    // Extract token symbols - try multiple field names and also parse from value strings like "0.02 SOL"
    const extractToken = (primary: string | undefined, ...fallbacks: (string | undefined)[]): string | undefined => {
      const candidates = [primary, ...fallbacks].filter(Boolean);
      for (const val of candidates) {
        if (!val) continue;
        const str = String(val).trim();
        // If it's a clean symbol (no spaces, no numbers), use directly
        if (/^[A-Za-z]{2,10}$/.test(str)) return str;
        // Try to extract symbol from strings like "0.02 SOL" or "SOL 0.02"
        const match = str.match(/\b([A-Za-z]{2,10})\b/);
        if (match) return match[1];
      }
      return undefined;
    };

    const fromToken = extractToken(
      data.fromToken, d.fromToken, d.origem, d.from, d.de,
      // Also try parsing the summary for "X SOL para Y"
    );
    const toToken = extractToken(
      data.toToken, d.toToken, d.destino, d.to, d.para,
    );
    const amount = extractAmount(data);

    // If still missing, try to parse from summary: "swap de 0.02 SOL para USDT"
    let finalFrom = fromToken;
    let finalTo = toToken;
    let finalAmount = amount;
    
    if ((!finalFrom || !finalTo || !finalAmount) && data.summary) {
      const swapMatch = data.summary.match(/(\d+[.,]?\d*)\s*([A-Za-z]{2,10})\s*(?:para|→|->|to)\s*([A-Za-z]{2,10})/i);
      if (swapMatch) {
        if (!finalAmount || finalAmount <= 0) finalAmount = parseFloat(swapMatch[1].replace(',', '.'));
        if (!finalFrom) finalFrom = swapMatch[2];
        if (!finalTo) finalTo = swapMatch[3];
      }
    }

    console.log(`🔍 [AlfredExecutor] Parsed swap data:`, { fromToken: finalFrom, toToken: finalTo, amount: finalAmount });

    if (!finalFrom || !finalTo || !finalAmount || finalAmount <= 0) {
      console.error(`❌ [AlfredExecutor] Missing swap fields — fromToken: ${finalFrom}, toToken: ${finalTo}, amount: ${finalAmount}`);
      return { success: false, error: `Dados insuficientes para executar o swap. Informe origem, destino e valor.` };
    }

    // Normalize aliases
    const tokenAliases: Record<string, string> = {
      'TETHER': 'USDT', 'BITCOIN': 'BTC', 'ETHEREUM': 'ETH', 'SOLANA': 'SOL',
    };
    const fromNorm = tokenAliases[finalFrom.toUpperCase()] || finalFrom.toUpperCase();
    const toNorm = tokenAliases[finalTo.toUpperCase()] || finalTo.toUpperCase();

    console.log(`🐋 [AlfredExecutor] Swap: ${amount} ${fromToken} → ${toToken}`);

    console.log(`🐋 [AlfredExecutor] Fetching Jupiter quote: ${amount} ${fromToken} → ${toToken}`);
    const quote = await jupiterService.getQuote(fromToken, toToken, amount);
    if (!quote || !quote.rawQuote) {
      return { success: false, error: `Não foi possível obter cotação para ${fromToken} → ${toToken}. Tente pela tela de Troca ou tente novamente.` };
    }
    console.log(`🐋 [AlfredExecutor] Quote received: ${quote.inputAmount} ${quote.inputSymbol} → ${quote.outputAmount} ${quote.outputSymbol}`);

    const signTransaction = async (tx: VersionedTransaction): Promise<VersionedTransaction> => {
      return await signVersionedTransaction(tx, wallets as any[]);
    };

    const result = await jupiterService.executeSwap(quote.rawQuote, address, signTransaction);
    if (!result.success) return { success: false, error: result.error || 'Transação falhou' };

    console.log(`✅ [AlfredExecutor] Swap confirmed: ${result.txSignature}`);

    // Whaile fee + DB save (best-effort)
    try {
      const { data: { user: supaUser } } = await supabase.auth.getUser();
      if (supaUser) {
        await supabase.from('whaile_fees').insert({
          wallet_address: address, feature: 'alfred_swap',
          fee_amount: amount * WHAILE_FEE_RATE, fee_token: fromToken.toUpperCase(),
          tx_hash: result.txSignature || null,
        });
        await supabase.from('transactions').insert({
          user_id: supaUser.id, transaction_type: 'swap' as const,
          from_asset: fromToken.toUpperCase(), to_asset: toToken.toUpperCase(),
          from_amount: quote.inputAmount, to_amount: quote.outputAmount,
          tx_hash: result.txSignature || null, status: 'confirmed' as const,
          metadata: { source: 'alfred_chat', priceImpact: quote.priceImpact, fee: quote.fee, route: quote.route },
        });
      }
    } catch (e) { console.warn('[AlfredExecutor] DB save failed:', e); }

    window.dispatchEvent(new CustomEvent('portfolio-updated', {
      detail: { timestamp: Date.now(), source: 'alfred-swap', fromCrypto: fromToken.toUpperCase(), toCrypto: toToken.toUpperCase(), fromAmount: quote.inputAmount, toAmount: quote.outputAmount }
    }));

    return { success: true, txSignature: result.txSignature, actualOutput: quote.outputAmount, outputSymbol: toToken.toUpperCase() };
  }, [address, wallets]);

  // ─── STAKING ───
  const executeStaking = useCallback(async (data: ConfirmationData): Promise<ExecutionResult> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };

    const amount = extractAmount(data);
    if (!amount || amount <= 0) return { success: false, error: 'Valor inválido para staking' };

    // Determine type: classic (SolBlaze) or premium (Jito)
    const detailsStr = JSON.stringify(data.details || {}).toLowerCase();
    const isPremium = detailsStr.includes('premium') || detailsStr.includes('jito');

    const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
    const legacySign = createLegacyTransactionSigner(wallets as any[]);

    console.log(`🐋 [AlfredExecutor] Staking ${amount} SOL (${isPremium ? 'Jito/Premium' : 'SolBlaze/Classic'})`);

    const stakingService = isPremium ? jitoStaking : classicStaking;
    const txId = await stakingService.deposit(connection, legacySign, address, amount);

    console.log(`✅ [AlfredExecutor] Staking confirmed: ${txId}`);

    // Save to Supabase
    try {
      const rate = await stakingService.getExchangeRate(connection);
      await supabase.from('staking_deposits').insert({
        wallet_address: address, amount_sol: amount,
        type: isPremium ? 'premium' : 'classic', exchange_rate: rate,
      });
    } catch (e) { console.warn('[AlfredExecutor] Staking DB save failed:', e); }

    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-staking' } }));

    return { success: true, txSignature: txId, actualOutput: amount, outputSymbol: isPremium ? 'jitoSOL' : 'bSOL' };
  }, [address, wallets]);

  // ─── FARMING ───
  const executeFarming = useCallback(async (data: ConfirmationData): Promise<ExecutionResult> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };

    const amount = extractAmount(data);
    if (!amount || amount <= 0) return { success: false, error: 'Valor inválido para farming' };

    // Extract pool key from details
    const detailsStr = JSON.stringify(data.details || {}).toLowerCase();
    const poolMatch = detailsStr.match(/(sol\/usdc|sol\/usdt|usdt\/usdc|btc\/usdc|eth\/usdc)/i);
    const poolKey = poolMatch ? poolMatch[1].toUpperCase().replace('BTC', 'Bitcoin').replace('ETH', 'Ethereum') as PoolKey : 'SOL/USDC' as PoolKey;

    const legacySign = createLegacyTransactionSigner(wallets as any[]);

    // Split 50/50 if only one amount
    const amountA = data.details?.amountA ? parseFloat(String(data.details.amountA)) : amount / 2;
    const amountB = data.details?.amountB ? parseFloat(String(data.details.amountB)) : amount / 2;

    console.log(`🐋 [AlfredExecutor] Farming ${poolKey}: ${amountA} + ${amountB}`);

    const result = await addLiquidity(legacySign, address, poolKey, amountA, amountB);
    if (!result.success) return { success: false, error: result.error || 'Farming falhou' };

    console.log(`✅ [AlfredExecutor] Farming confirmed: ${result.txHash}`);

    try {
      await supabase.from('farming_deposits').insert({
        wallet_address: address, pool: poolKey,
        amount_token_a: amountA, amount_token_b: amountB,
      });
    } catch (e) { console.warn('[AlfredExecutor] Farming DB save failed:', e); }

    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-farming' } }));

    return { success: true, txSignature: result.txHash, actualOutput: amount, outputSymbol: poolKey };
  }, [address, wallets]);

  // ─── LIQUIDEZ ───
  const executeLiquidez = useCallback(async (data: ConfirmationData): Promise<ExecutionResult> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };

    const amount = extractAmount(data);
    if (!amount || amount <= 0) return { success: false, error: 'Valor inválido para liquidez' };

    const detailsStr = JSON.stringify(data.details || {}).toLowerCase();
    const poolMatch = detailsStr.match(/(sol\/usdt|sol\/usdc|usdt\/usdc|bitcoin\/usdc|bitcoin\/sol|ethereum\/usdc|ethereum\/sol)/i);
    const poolKey = poolMatch ? poolMatch[1].toUpperCase() as LiquidityPoolKey : 'SOL/USDT' as LiquidityPoolKey;

    const legacySign = createLegacyTransactionSigner(wallets as any[]);
    const amountA = data.details?.amountA ? parseFloat(String(data.details.amountA)) : amount / 2;
    const amountB = data.details?.amountB ? parseFloat(String(data.details.amountB)) : amount / 2;

    console.log(`🐋 [AlfredExecutor] Liquidez ${poolKey}: ${amountA} + ${amountB}`);

    const result = await addLiquidityToPool(legacySign, address, poolKey, amountA, amountB);
    if (!result.success) return { success: false, error: result.error || 'Liquidez falhou' };

    console.log(`✅ [AlfredExecutor] Liquidez confirmed: ${result.txHash}`);

    try {
      await supabase.from('farming_deposits').insert({
        wallet_address: address, pool: `liq-${poolKey}`,
        amount_token_a: amountA, amount_token_b: amountB,
      });
    } catch (e) { console.warn('[AlfredExecutor] Liquidez DB save failed:', e); }

    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-liquidez' } }));

    return { success: true, txSignature: result.txHash, actualOutput: amount, outputSymbol: poolKey };
  }, [address, wallets]);

  // ─── RENDA REAL ───
  const executeRendaReal = useCallback(async (data: ConfirmationData): Promise<ExecutionResult> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };

    const amount = extractAmount(data);
    if (!amount || amount <= 0) return { success: false, error: 'Valor inválido para renda real' };

    const detailsStr = JSON.stringify(data.details || {}).toLowerCase();

    // Kamino lending path
    if (detailsStr.includes('kamino') || detailsStr.includes('moderado')) {
      console.log(`🐋 [AlfredExecutor] Renda Real Kamino: ${amount} USDC`);
      const userPubkey = new PublicKey(address);
      const tx = await buildKaminoDepositTx(userPubkey, amount);

      // Sign versioned transaction
      const signedTx = await signVersionedTransaction(tx, wallets as any[]);
      const result = await sendKaminoTransaction(signedTx);
      if (!result.success) return { success: false, error: result.error || 'Depósito Kamino falhou' };

      try {
        await supabase.from('rwa_investments').insert({
          wallet_address: address, asset: 'KAMINO-USDC',
          amount_usdc: amount, amount_usdy: 0, tx_hash: result.txSignature || null,
        });
      } catch (e) { console.warn('[AlfredExecutor] RWA DB save failed:', e); }

      window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-renda-real' } }));

      return { success: true, txSignature: result.txSignature, actualOutput: amount, outputSymbol: 'USDC (Kamino)' };
    }

    // Default: USDY via Jupiter swap (USDC → USDY)
    console.log(`🐋 [AlfredExecutor] Renda Real USDY: ${amount} USDC → USDY`);

    const quote = await jupiterService.getQuote('USDC', 'USDY', amount);
    if (!quote || !quote.rawQuote) return { success: false, error: 'Não foi possível obter cotação USDC → USDY' };

    const signTx = async (tx: VersionedTransaction) => signVersionedTransaction(tx, wallets as any[]);
    const result = await jupiterService.executeSwap(quote.rawQuote, address, signTx);
    if (!result.success) return { success: false, error: result.error || 'Swap USDC → USDY falhou' };

    try {
      await supabase.from('rwa_investments').insert({
        wallet_address: address, asset: 'USDY',
        amount_usdc: amount, amount_usdy: quote.outputAmount, tx_hash: result.txSignature || null,
      });
    } catch (e) { console.warn('[AlfredExecutor] RWA DB save failed:', e); }

    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-renda-real' } }));

    return { success: true, txSignature: result.txSignature, actualOutput: quote.outputAmount, outputSymbol: 'USDY' };
  }, [address, wallets]);

  // ─── EMPRESTAR (Lending) ───
  const executeEmprestar = useCallback(async (data: ConfirmationData): Promise<ExecutionResult> => {
    if (!address) return { success: false, error: 'Carteira não conectada' };

    const amount = extractAmount(data);
    if (!amount || amount <= 0) return { success: false, error: 'Valor inválido para empréstimo' };

    console.log(`🐋 [AlfredExecutor] Emprestar (Lending): ${amount} USDC via Kamino`);

    const userPubkey = new PublicKey(address);
    const tx = await buildKaminoDepositTx(userPubkey, amount);
    const signedTx = await signVersionedTransaction(tx, wallets as any[]);
    const result = await sendKaminoTransaction(signedTx);

    if (!result.success) return { success: false, error: result.error || 'Depósito Kamino (Lending) falhou' };

    console.log(`✅ [AlfredExecutor] Lending confirmed: ${result.txSignature}`);

    try {
      await supabase.from('rwa_investments').insert({
        wallet_address: address, asset: 'KAMINO-LENDING-USDC',
        amount_usdc: amount, amount_usdy: 0, tx_hash: result.txSignature || null,
      });
    } catch (e) { console.warn('[AlfredExecutor] Lending DB save failed:', e); }

    window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'alfred-lending' } }));

    return { success: true, txSignature: result.txSignature, actualOutput: amount, outputSymbol: 'USDC (Kamino Lending)' };
  }, [address, wallets]);

  // ─── MAIN EXECUTOR ───
  const execute = useCallback(async (data: ConfirmationData): Promise<ExecutionResult> => {
    if (isExecuting) return { success: false, error: 'Operação já em andamento' };
    setIsExecuting(true);

    try {
      switch (data.operation) {
        case 'swap':
          return await executeSwap(data);
        case 'staking':
          return await executeStaking(data);
        case 'farming':
          return await executeFarming(data);
        case 'liquidez':
          return await executeLiquidez(data);
        case 'renda_real':
          return await executeRendaReal(data);
        case 'emprestar':
          return await executeEmprestar(data);
        case 'pegar_emprestado':
          return {
            success: false,
            error: 'Para pegar emprestado, use a tela dedicada em Ganhar → Pegar Emprestado. O processo requer depositar garantia e depois solicitar o empréstimo em duas etapas separadas.',
          };
        default:
          return { success: false, error: `Operação desconhecida: ${data.operation}` };
      }
    } catch (err: any) {
      console.error('[AlfredExecutor] Unexpected error:', err);
      if (err.message?.includes('User rejected')) {
        return { success: false, error: 'Transação cancelada pelo usuário' };
      }
      return { success: false, error: err.message || 'Erro inesperado. Tente novamente.' };
    } finally {
      setIsExecuting(false);
    }
  }, [isExecuting, executeSwap, executeStaking, executeFarming, executeLiquidez, executeRendaReal, executeEmprestar]);

  return { execute, isExecuting };
}
