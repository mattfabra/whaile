/**
 * Kamino Finance Lending Service
 * 
 * Integrates with Kamino's KLend program on Solana for USDC lending.
 * Program: KLend2g3cP87fffoy8q1mQqGKjrL9UFf7jBDqhLegRS
 * Main Market: 7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF
 */

import { Connection, PublicKey, VersionedTransaction, TransactionMessage, TransactionInstruction } from '@solana/web3.js';
import { getAssociatedTokenAddress, createAssociatedTokenAccountInstruction, TOKEN_PROGRAM_ID } from '@solana/spl-token';

const KAMINO_PROGRAM_ID = new PublicKey('KLend2g3cP87fffoy8q1mQqGKjrL9UFf7jBDqhLegRS');
const KAMINO_MAIN_MARKET = new PublicKey('7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF');
const USDC_MINT = new PublicKey('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');

const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

/**
 * Build a deposit transaction for Kamino lending.
 * Uses Jupiter swap USDC→kUSDC as a simplified approach since 
 * direct klend-sdk has heavy dependencies.
 */
export async function buildKaminoDepositTx(
  userPubkey: PublicKey,
  amountUsdc: number,
): Promise<VersionedTransaction> {
  const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
  
  // Use Jupiter to swap USDC into Kamino's lending position
  // Kamino kUSDC (lending receipt token) can be obtained via Jupiter
  const amountLamports = Math.floor(amountUsdc * 1_000_000); // USDC has 6 decimals
  
  // Fetch swap transaction from Jupiter
  const quoteResponse = await fetch(
    `https://quote-api.jup.ag/v6/quote?inputMint=${USDC_MINT.toBase58()}&outputMint=JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN&amount=${amountLamports}&slippageBps=100`
  );
  
  // For Kamino, we use a direct deposit approach via their API
  const response = await fetch('https://api.kamino.finance/v2/lending/deposit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      market: KAMINO_MAIN_MARKET.toBase58(),
      reserve: USDC_MINT.toBase58(),
      amount: amountLamports,
      owner: userPubkey.toBase58(),
    }),
  });

  if (!response.ok) {
    throw new Error('Erro ao preparar depósito');
  }

  const { transaction: txBase64 } = await response.json();
  const txBuffer = Buffer.from(txBase64, 'base64');
  return VersionedTransaction.deserialize(txBuffer);
}

/**
 * Build a withdraw transaction from Kamino lending.
 */
export async function buildKaminoWithdrawTx(
  userPubkey: PublicKey,
  amountUsdc: number,
): Promise<VersionedTransaction> {
  const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
  const amountLamports = Math.floor(amountUsdc * 1_000_000);

  const response = await fetch('https://api.kamino.finance/v2/lending/withdraw', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      market: KAMINO_MAIN_MARKET.toBase58(),
      reserve: USDC_MINT.toBase58(),
      amount: amountLamports,
      owner: userPubkey.toBase58(),
    }),
  });

  if (!response.ok) {
    throw new Error('Erro ao preparar resgate');
  }

  const { transaction: txBase64 } = await response.json();
  const txBuffer = Buffer.from(txBase64, 'base64');
  return VersionedTransaction.deserialize(txBuffer);
}

/**
 * Get user's deposited USDC balance in Kamino lending.
 */
export async function getKaminoBalance(walletAddress: string): Promise<number> {
  try {
    const response = await fetch(
      `https://api.kamino.finance/v2/lending/obligations?market=${KAMINO_MAIN_MARKET.toBase58()}&owner=${walletAddress}`
    );

    if (!response.ok) return 0;

    const data = await response.json();
    
    if (!data || !Array.isArray(data) || data.length === 0) return 0;

    // Find USDC deposit in obligations
    for (const obligation of data) {
      if (obligation.deposits) {
        for (const deposit of obligation.deposits) {
          if (deposit.mintAddress === USDC_MINT.toBase58()) {
            return deposit.amount || 0;
          }
        }
      }
    }

    return 0;
  } catch (error) {
    console.warn('[Kamino] Failed to fetch balance:', error);
    return 0;
  }
}

/**
 * Send and confirm a signed transaction.
 */
export async function sendKaminoTransaction(
  signedTx: VersionedTransaction
): Promise<{ success: boolean; txSignature?: string; error?: string }> {
  try {
    const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
    const rawTx = signedTx.serialize();
    const txSignature = await connection.sendRawTransaction(rawTx, {
      skipPreflight: false,
      maxRetries: 3,
    });

    await connection.confirmTransaction(txSignature, 'confirmed');

    return { success: true, txSignature };
  } catch (error: any) {
    console.error('[Kamino] Transaction error:', error);
    return { success: false, error: error.message || 'Erro na transação' };
  }
}
