import { Connection, PublicKey, SystemProgram, TransactionMessage, VersionedTransaction } from '@solana/web3.js';
import { supabase } from '@/integrations/supabase/client';

// Fee wallet
export const WHAILE_FEE_WALLET = 'remqXNDbFcFy8J69szpv38jYCg6QHfyUXf3cFRuBG9M';

// Fee rates — TEMPORARIAMENTE DESATIVADAS (kill switch global).
// Para reativar, restaurar: SWAP=0.001, YIELD=0.05, BORROW=0.001.
export const SWAP_FEE_RATE = 0;
export const YIELD_FEE_RATE = 0;
export const BORROW_FEE_RATE = 0;

// Fee calculation helpers
export const calculateSwapFee = (amount: number): number => amount * SWAP_FEE_RATE;
export const calculateBorrowFee = (amount: number): number => amount * BORROW_FEE_RATE;
export const calculateYieldFee = (yieldAmount: number): number => {
  if (yieldAmount <= 0) return 0;
  return yieldAmount * YIELD_FEE_RATE;
};

/**
 * Send SOL fee to Whaile wallet. Best-effort: never blocks main operation.
 * Accepts a simple signer: (tx: VersionedTransaction) => Promise<VersionedTransaction>
 */
export async function sendWhaileFeeSOL(
  fromAddress: string,
  amountSol: number,
  signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>,
): Promise<{ success: boolean; txHash?: string }> {
  try {
    if (amountSol <= 0) return { success: true };

    const rpcUrl = import.meta.env.VITE_SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=701d5521-920e-4e1f-81eb-6a1094eb85ef';
    const connection = new Connection(rpcUrl);
    const fromPubkey = new PublicKey(fromAddress);
    const toPubkey = new PublicKey(WHAILE_FEE_WALLET);
    const lamports = Math.floor(amountSol * 1e9);

    const { blockhash } = await connection.getLatestBlockhash();

    const messageV0 = new TransactionMessage({
      payerKey: fromPubkey,
      recentBlockhash: blockhash,
      instructions: [
        SystemProgram.transfer({ fromPubkey, toPubkey, lamports }),
      ],
    }).compileToV0Message();

    const tx = new VersionedTransaction(messageV0);
    const signedTx = await signTransaction(tx);
    const rawTx = signedTx.serialize();
    const txHash = await connection.sendRawTransaction(rawTx, { skipPreflight: true });
    
    console.log(`[WhaileFee] Fee sent: ${amountSol} SOL, tx: ${txHash}`);
    return { success: true, txHash };
  } catch (error) {
    console.warn('[WhaileFee] Fee transfer failed (non-blocking):', error);
    return { success: false };
  }
}

/**
 * Save fee record to Supabase for auditing.
 */
export async function saveFeeToDB(
  walletAddress: string,
  feature: string,
  feeAmount: number,
  feeToken: string,
  feeAmountBrl: number,
  txHash?: string
): Promise<void> {
  try {
    await supabase.from('whaile_fees' as any).insert({
      wallet_address: walletAddress,
      feature,
      fee_amount: feeAmount,
      fee_token: feeToken,
      fee_amount_brl: feeAmountBrl,
      tx_hash: txHash || null,
    });
  } catch (error) {
    console.warn('[WhaileFee] Failed to save fee to DB:', error);
  }
}

/**
 * Format fee display string
 */
export function formatFeeDisplay(rate: string, amount: number, token: string, brlRate?: number | null): string {
  const brlStr = brlRate ? ` (≈ R$ ${(amount * brlRate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})` : '';
  return `Taxa Whaile: ${rate} = ${amount.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 6 })} ${token}${brlStr}`;
}
