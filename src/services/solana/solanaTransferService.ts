import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';

const RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

export interface TransferResult {
  success: boolean;
  signature?: string;
  error?: string;
}

/**
 * Sends SOL from the connected Privy wallet to a destination address.
 * Uses SystemProgram.transfer + Privy/Phantom signTransaction + Helius RPC.
 */
export async function sendSolTransfer(
  fromAddress: string,
  toAddress: string,
  amountSol: number,
  signTransaction: (tx: Transaction) => Promise<Transaction>
): Promise<TransferResult> {
  try {
    // Validate destination address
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

    // Check balance
    const balance = await connection.getBalance(fromPubkey);
    const lamportsToSend = Math.round(amountSol * LAMPORTS_PER_SOL);
    
    // Reserve ~0.005 SOL for fees
    const FEE_RESERVE = 5000;
    if (lamportsToSend + FEE_RESERVE > balance) {
      const available = (balance - FEE_RESERVE) / LAMPORTS_PER_SOL;
      return { success: false, error: `Saldo insuficiente. Disponível: ${Math.max(0, available).toFixed(6)} SOL` };
    }

    // Build transaction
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

    // Sign via Privy/Phantom provider
    const provider = (window as any).solana;
    if (!provider?.signTransaction) {
      return { success: false, error: 'Carteira Solana não disponível para assinatura' };
    }

    console.log('📤 [SOL Transfer] Signing transaction...');
    const signedTx = await provider.signTransaction(transaction);

    // Send via Helius RPC
    console.log('📤 [SOL Transfer] Sending transaction via RPC...');
    const rawTransaction = signedTx.serialize();
    const signature = await connection.sendRawTransaction(rawTransaction, {
      skipPreflight: false,
      maxRetries: 3,
    });

    console.log('📤 [SOL Transfer] Confirming...', signature);
    const confirmation = await connection.confirmTransaction(
      { signature, blockhash, lastValidBlockHeight },
      'confirmed'
    );

    if (confirmation.value.err) {
      return { success: false, error: 'Transação falhou na confirmação' };
    }

    console.log('✅ [SOL Transfer] Success:', signature);
    return { success: true, signature };
  } catch (err: any) {
    console.error('❌ [SOL Transfer] Error:', err);
    
    // User rejected
    if (err.message?.includes('User rejected') || err.code === 4001) {
      return { success: false, error: 'Transação cancelada pelo usuário' };
    }
    
    return { success: false, error: err.message || 'Erro ao enviar transação' };
  }
}
