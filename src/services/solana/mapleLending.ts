import { Connection, PublicKey, VersionedTransaction, TransactionMessage, TransactionInstruction } from '@solana/web3.js';

const HELIUS_RPC = 'https://mainnet.helius-rpc.com/?api-key=59e79288-cd15-4e42-8a08-4d38cfef6ed2';
const USDC_MINT_ADDRESS = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const MAPLE_PROGRAM_ADDRESS = 'mpL3MztkKk8ZSCm28aqYhT2WkTKBJFxdqS8sPf4MFyn';

const getConnection = () => new Connection(HELIUS_RPC, 'confirmed');

export const getMapleBalance = async (walletAddress: string): Promise<number> => {
  try {
    const connection = getConnection();
    const wallet = new PublicKey(walletAddress);
    const tokenAccounts = await connection.getParsedTokenAccountsByOwner(wallet, {
      programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
    });
    
    for (const account of tokenAccounts.value) {
      const info = account.account.data.parsed?.info;
      if (info?.mint === USDC_MINT_ADDRESS) {
        return parseFloat(info.tokenAmount?.uiAmountString || '0');
      }
    }
    return 0;
  } catch (e) {
    console.warn('[Maple] Balance fetch error:', e);
    return 0;
  }
};

export const buildMapleDepositTx = async (
  walletPubkey: PublicKey,
  amountUsdc: number,
): Promise<VersionedTransaction> => {
  const connection = getConnection();
  const programId = new PublicKey(MAPLE_PROGRAM_ADDRESS);
  const usdcMint = new PublicKey(USDC_MINT_ADDRESS);

  const data = Buffer.alloc(9);
  data.writeUInt8(0, 0);
  const lamports = BigInt(Math.round(amountUsdc * 1e6));
  data.writeBigUInt64LE(lamports, 1);

  const ix = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: walletPubkey, isSigner: true, isWritable: true },
      { pubkey: usdcMint, isSigner: false, isWritable: false },
    ],
    data,
  });

  const { blockhash } = await connection.getLatestBlockhash('confirmed');
  const messageV0 = new TransactionMessage({
    payerKey: walletPubkey,
    recentBlockhash: blockhash,
    instructions: [ix],
  }).compileToV0Message();

  return new VersionedTransaction(messageV0);
};

export const buildMapleWithdrawTx = async (
  walletPubkey: PublicKey,
  amountUsdc: number,
): Promise<VersionedTransaction> => {
  const connection = getConnection();
  const programId = new PublicKey(MAPLE_PROGRAM_ADDRESS);

  const data = Buffer.alloc(9);
  data.writeUInt8(1, 0);
  const lamports = BigInt(Math.round(amountUsdc * 1e6));
  data.writeBigUInt64LE(lamports, 1);

  const ix = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: walletPubkey, isSigner: true, isWritable: true },
    ],
    data,
  });

  const { blockhash } = await connection.getLatestBlockhash('confirmed');
  const messageV0 = new TransactionMessage({
    payerKey: walletPubkey,
    recentBlockhash: blockhash,
    instructions: [ix],
  }).compileToV0Message();

  return new VersionedTransaction(messageV0);
};

export const sendMapleTransaction = async (
  signedTx: VersionedTransaction,
): Promise<{ success: boolean; txSignature?: string; error?: string }> => {
  try {
    const connection = getConnection();
    const signature = await connection.sendRawTransaction(signedTx.serialize(), {
      skipPreflight: false,
      preflightCommitment: 'confirmed',
    });
    await connection.confirmTransaction(signature, 'confirmed');
    return { success: true, txSignature: signature };
  } catch (e: any) {
    return { success: false, error: e.message || 'Erro na transação' };
  }
};
