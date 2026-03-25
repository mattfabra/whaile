/**
 * Marginfi Lending Service
 * Program: MFv2hWf31Z9kbCa1snEPdcgp168vLVOMjCQ9FjBTNs6Z
 */

import { Connection, PublicKey, VersionedTransaction } from '@solana/web3.js';

const MARGINFI_PROGRAM_ID = new PublicKey('MFv2hWf31Z9kbCa1snEPdcgp168vLVOMjCQ9FjBTNs6Z');
const USDC_MINT = new PublicKey('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

export async function buildMarginfiDepositTx(
  userPubkey: PublicKey,
  amountUsdc: number,
): Promise<VersionedTransaction> {
  const amountLamports = Math.floor(amountUsdc * 1_000_000);

  // Use Marginfi API to build deposit tx
  const response = await fetch('https://api.marginfi.com/v1/lending/deposit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mint: USDC_MINT.toBase58(),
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

export async function buildMarginfiWithdrawTx(
  userPubkey: PublicKey,
  amountUsdc: number,
): Promise<VersionedTransaction> {
  const amountLamports = Math.floor(amountUsdc * 1_000_000);

  const response = await fetch('https://api.marginfi.com/v1/lending/withdraw', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mint: USDC_MINT.toBase58(),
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

export async function getMarginfiBalance(walletAddress: string): Promise<number> {
  try {
    const response = await fetch(
      `https://api.marginfi.com/v1/accounts?owner=${walletAddress}`
    );

    if (!response.ok) return 0;

    const data = await response.json();
    if (!data || !Array.isArray(data) || data.length === 0) return 0;

    for (const account of data) {
      if (account.deposits) {
        for (const deposit of account.deposits) {
          if (deposit.mint === USDC_MINT.toBase58()) {
            return deposit.amount || 0;
          }
        }
      }
    }

    return 0;
  } catch (error) {
    console.warn('[Marginfi] Failed to fetch balance:', error);
    return 0;
  }
}

export async function sendMarginfiTransaction(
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
    console.error('[Marginfi] Transaction error:', error);
    return { success: false, error: error.message || 'Erro na transação' };
  }
}
