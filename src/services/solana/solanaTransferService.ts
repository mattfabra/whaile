import {
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountInstruction,
  createTransferCheckedInstruction,
  getAccount,
  getMint,
  TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
} from '@solana/spl-token';
import { getSolanaConnection } from './rpc';
import {
  baseUnitsToScaledUiAmount,
  readScaledUiMultipliers,
  scaledUiAmountToBaseUnits,
} from './scaledUiAmount';
import { DEFAULT_LOCALE, readStoredLocale } from '@/lib/i18n/locale';
import { translate, type MessageKey } from '@/lib/i18n/messages';

const t = (key: MessageKey) => translate(readStoredLocale() || DEFAULT_LOCALE, key);

export interface TransferResult {
  success: boolean;
  signature?: string;
  /** true quando a tx foi aceita pela rede mas a confirmação ainda não chegou. */
  pending?: boolean;
  error?: string;
}

/**
 * Validate Solana base58 address (32-44 chars, no 0OIl).
 */
export function isValidSolanaAddress(addr: string): boolean {
  if (!addr || typeof addr !== 'string') return false;
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(addr)) return false;
  try {
    new PublicKey(addr);
    return true;
  } catch {
    return false;
  }
}

/**
 * Sends SOL from the connected Privy wallet to a destination address.
 */
export async function sendSolTransfer(
  fromAddress: string,
  toAddress: string,
  amountSol: number,
  signTransaction: (tx: Transaction) => Promise<Transaction>
): Promise<TransferResult> {
  try {
    let toPubkey: PublicKey;
    try {
      toPubkey = new PublicKey(toAddress);
    } catch {
      return { success: false, error: t('transfer.invalidDest') };
    }

    if (amountSol <= 0) {
      return { success: false, error: t('transfer.amountPositive') };
    }

    const fromPubkey = new PublicKey(fromAddress);
    const connection = getSolanaConnection();

    const balance = await connection.getBalance(fromPubkey);
    const lamportsToSend = Math.round(amountSol * LAMPORTS_PER_SOL);

    const FEE_RESERVE = 5000;
    if (lamportsToSend + FEE_RESERVE > balance) {
      const available = (balance - FEE_RESERVE) / LAMPORTS_PER_SOL;
      return {
        success: false,
        error: t('transfer.insufficientSol').replace('{amount}', Math.max(0, available).toFixed(6)),
      };
    }

    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey,
        toPubkey,
        lamports: lamportsToSend,
      })
    );

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = fromPubkey;

    console.log('📤 [SOL Transfer] Signing transaction...');
    const signedTx = await signTransaction(transaction);

    console.log('📤 [SOL Transfer] Sending transaction via RPC...');
    const rawTransaction = signedTx.serialize();
    let signature: string | undefined;
    try {
      signature = await connection.sendRawTransaction(rawTransaction, {
        skipPreflight: false,
        maxRetries: 3,
      });
    } catch (sendErr: any) {
      console.error('❌ [SOL Transfer] send failed:', sendErr);
      return { success: false, error: sendErr?.message || t('transfer.sendFailed') };
    }

    console.log('📤 [SOL Transfer] Confirming...', signature);
    try {
      const confirmation = await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        'confirmed'
      );

      if (confirmation.value.err) {
        return { success: false, signature, error: t('transfer.confirmFailed') };
      }

      console.log('✅ [SOL Transfer] Success:', signature);
      return { success: true, signature };
    } catch (confirmErr: any) {
      // Já na mempool/bloco: devolver signature para evitar reenvio duplicado.
      console.warn('⚠️ [SOL Transfer] Confirm timeout/error; signature retained:', signature, confirmErr);
      return {
        success: false,
        pending: true,
        signature,
        error: t('transfer.pendingNetwork'),
      };
    }
  } catch (err: any) {
    console.error('❌ [SOL Transfer] Error:', err);
    if (err.message?.includes('User rejected') || err.code === 4001) {
      return { success: false, error: t('tx.cancelledByUser') };
    }
    return { success: false, error: err.message || t('transfer.sendError') };
  }
}

/**
 * Sends an SPL token from the connected wallet to a destination address.
 * Uses TransferChecked. Creates the destination ATA if it doesn't exist.
 */
export async function sendSplTransfer(
  fromAddress: string,
  toAddress: string,
  mintAddress: string,
  amount: number,
  signTransaction: (tx: Transaction) => Promise<Transaction>
): Promise<TransferResult> {
  try {
    let toPubkey: PublicKey;
    let mintPubkey: PublicKey;
    try {
      toPubkey = new PublicKey(toAddress);
      mintPubkey = new PublicKey(mintAddress);
    } catch {
      return { success: false, error: t('transfer.invalidDestOrMint') };
    }

    if (amount <= 0) {
      return { success: false, error: t('transfer.amountPositive') };
    }

    const fromPubkey = new PublicKey(fromAddress);
    const connection = getSolanaConnection();

    // Detect token program (Token-2022 vs classic)
    let tokenProgramId: PublicKey = TOKEN_PROGRAM_ID;
    let mintInfo;
    try {
      mintInfo = await getMint(connection, mintPubkey, 'confirmed', TOKEN_PROGRAM_ID);
    } catch {
      try {
        mintInfo = await getMint(connection, mintPubkey, 'confirmed', TOKEN_2022_PROGRAM_ID);
        tokenProgramId = TOKEN_2022_PROGRAM_ID;
      } catch {
        return { success: false, error: t('transfer.mintNotFound') };
      }
    }

    const decimals = mintInfo.decimals;
    let multiplier: number;
    try {
      multiplier = (await readScaledUiMultipliers(connection, [mintAddress])).get(mintAddress) ?? 1;
    } catch {
      return { success: false, error: t('transfer.scaleFailed') };
    }
    const rawAmount = BigInt(scaledUiAmountToBaseUnits(amount, decimals, multiplier));

    const fromAta = getAssociatedTokenAddressSync(mintPubkey, fromPubkey, false, tokenProgramId);
    const toAta = getAssociatedTokenAddressSync(mintPubkey, toPubkey, false, tokenProgramId);

    // Check sender balance
    try {
      const fromAcct = await getAccount(connection, fromAta, 'confirmed', tokenProgramId);
      if (fromAcct.amount < rawAmount) {
        const available = baseUnitsToScaledUiAmount(fromAcct.amount, decimals, multiplier);
        return {
          success: false,
          error: t('transfer.insufficientToken').replace(
            '{amount}',
            available.toFixed(decimals).replace(/\.?0+$/, ''),
          ),
        };
      }
    } catch {
      return { success: false, error: t('transfer.noToken') };
    }

    const transaction = new Transaction();

    // Create destination ATA if missing
    const toAtaInfo = await connection.getAccountInfo(toAta);
    if (!toAtaInfo) {
      transaction.add(
        createAssociatedTokenAccountInstruction(
          fromPubkey,
          toAta,
          toPubkey,
          mintPubkey,
          tokenProgramId
        )
      );
    }

    transaction.add(
      createTransferCheckedInstruction(
        fromAta,
        mintPubkey,
        toAta,
        fromPubkey,
        rawAmount,
        decimals,
        [],
        tokenProgramId
      )
    );

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = fromPubkey;

    console.log('📤 [SPL Transfer] Signing...');
    const signedTx = await signTransaction(transaction);

    console.log('📤 [SPL Transfer] Sending...');
    const rawTx = signedTx.serialize();
    let signature: string | undefined;
    try {
      signature = await connection.sendRawTransaction(rawTx, {
        skipPreflight: false,
        maxRetries: 3,
      });
    } catch (sendErr: any) {
      console.error('❌ [SPL Transfer] send failed:', sendErr);
      return { success: false, error: sendErr?.message || t('transfer.tokenSendFailed') };
    }

    console.log('📤 [SPL Transfer] Confirming...', signature);
    try {
      const confirmation = await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        'confirmed'
      );

      if (confirmation.value.err) {
        return { success: false, signature, error: t('transfer.confirmFailed') };
      }

      console.log('✅ [SPL Transfer] Success:', signature);
      return { success: true, signature };
    } catch (confirmErr: any) {
      console.warn('⚠️ [SPL Transfer] Confirm timeout/error; signature retained:', signature, confirmErr);
      return {
        success: false,
        pending: true,
        signature,
        error: t('transfer.pendingNetwork'),
      };
    }
  } catch (err: any) {
    console.error('❌ [SPL Transfer] Error:', err);
    if (err.message?.includes('User rejected') || err.code === 4001) {
      return { success: false, error: t('tx.cancelledByUser') };
    }
    return { success: false, error: err.message || t('transfer.tokenSendError') };
  }
}
