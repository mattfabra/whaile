import {
  Connection,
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
import { getSolanaRpcUrl } from './rpc';
import {
  baseUnitsToScaledUiAmount,
  readScaledUiMultipliers,
  scaledUiAmountToBaseUnits,
} from './scaledUiAmount';

const RPC_URL = getSolanaRpcUrl();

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
      return { success: false, error: 'Endereço de destino inválido' };
    }

    if (amountSol <= 0) {
      return { success: false, error: 'Valor deve ser maior que zero' };
    }

    const fromPubkey = new PublicKey(fromAddress);
    const connection = new Connection(RPC_URL, 'confirmed');

    const balance = await connection.getBalance(fromPubkey);
    const lamportsToSend = Math.round(amountSol * LAMPORTS_PER_SOL);

    const FEE_RESERVE = 5000;
    if (lamportsToSend + FEE_RESERVE > balance) {
      const available = (balance - FEE_RESERVE) / LAMPORTS_PER_SOL;
      return { success: false, error: `Saldo insuficiente. Disponível: ${Math.max(0, available).toFixed(6)} SOL` };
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
      return { success: false, error: sendErr?.message || 'Falha ao enviar transação' };
    }

    console.log('📤 [SOL Transfer] Confirming...', signature);
    try {
      const confirmation = await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        'confirmed'
      );

      if (confirmation.value.err) {
        return { success: false, signature, error: 'Transação falhou na confirmação' };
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
        error: 'Transação enviada, mas a rede ainda não confirmou. Não envie de novo — confira no Solscan.',
      };
    }
  } catch (err: any) {
    console.error('❌ [SOL Transfer] Error:', err);
    if (err.message?.includes('User rejected') || err.code === 4001) {
      return { success: false, error: 'Transação cancelada pelo usuário' };
    }
    return { success: false, error: err.message || 'Erro ao enviar transação' };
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
      return { success: false, error: 'Endereço de destino ou mint inválido' };
    }

    if (amount <= 0) {
      return { success: false, error: 'Valor deve ser maior que zero' };
    }

    const fromPubkey = new PublicKey(fromAddress);
    const connection = new Connection(RPC_URL, 'confirmed');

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
        return { success: false, error: 'Mint do token não encontrado on-chain' };
      }
    }

    const decimals = mintInfo.decimals;
    let multiplier: number;
    try {
      multiplier = (await readScaledUiMultipliers(connection, [mintAddress])).get(mintAddress) ?? 1;
    } catch {
      return { success: false, error: 'Não foi possível confirmar a escala do token. Tente novamente.' };
    }
    const rawAmount = BigInt(scaledUiAmountToBaseUnits(amount, decimals, multiplier));

    const fromAta = getAssociatedTokenAddressSync(mintPubkey, fromPubkey, false, tokenProgramId);
    const toAta = getAssociatedTokenAddressSync(mintPubkey, toPubkey, false, tokenProgramId);

    // Check sender balance
    try {
      const fromAcct = await getAccount(connection, fromAta, 'confirmed', tokenProgramId);
      if (fromAcct.amount < rawAmount) {
        const available = baseUnitsToScaledUiAmount(fromAcct.amount, decimals, multiplier);
        return { success: false, error: `Saldo insuficiente. Disponível: ${available.toFixed(decimals).replace(/\.?0+$/, '')}` };
      }
    } catch {
      return { success: false, error: 'Você não possui esse token na carteira' };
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
      return { success: false, error: sendErr?.message || 'Falha ao enviar token' };
    }

    console.log('📤 [SPL Transfer] Confirming...', signature);
    try {
      const confirmation = await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        'confirmed'
      );

      if (confirmation.value.err) {
        return { success: false, signature, error: 'Transação falhou na confirmação' };
      }

      console.log('✅ [SPL Transfer] Success:', signature);
      return { success: true, signature };
    } catch (confirmErr: any) {
      console.warn('⚠️ [SPL Transfer] Confirm timeout/error; signature retained:', signature, confirmErr);
      return {
        success: false,
        pending: true,
        signature,
        error: 'Transação enviada, mas a rede ainda não confirmou. Não envie de novo — confira no Solscan.',
      };
    }
  } catch (err: any) {
    console.error('❌ [SPL Transfer] Error:', err);
    if (err.message?.includes('User rejected') || err.code === 4001) {
      return { success: false, error: 'Transação cancelada pelo usuário' };
    }
    return { success: false, error: err.message || 'Erro ao enviar token' };
  }
}
