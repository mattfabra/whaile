/**
 * Meteora Dynamic Vaults Service
 * Program: 24Uqj9JCLxUeoC3hGfh5W3s9FM9uCHDS2SG3LYwBpyTi
 */

import { Connection, PublicKey, VersionedTransaction } from '@solana/web3.js';

const METEORA_VAULT_PROGRAM_ADDRESS = '24Uqj9JCLxUeoC3hGfh5W3s9FM9uCHDS2SG3LYwBpyTi';
const USDC_MINT_ADDRESS = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=701d5521-920e-4e1f-81eb-6a1094eb85ef';

export async function buildMeteoraVaultDepositTx(
  userPubkey: PublicKey,
  amountUsdc: number,
): Promise<VersionedTransaction> {
  const amountLamports = Math.floor(amountUsdc * 1_000_000);

  const response = await fetch('https://app.meteora.ag/api/vault/deposit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      vault: METEORA_VAULT_PROGRAM_ADDRESS,
      mint: USDC_MINT_ADDRESS,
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

export async function buildMeteoraVaultWithdrawTx(
  userPubkey: PublicKey,
  amountUsdc: number,
): Promise<VersionedTransaction> {
  const amountLamports = Math.floor(amountUsdc * 1_000_000);

  const response = await fetch('https://app.meteora.ag/api/vault/withdraw', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      vault: METEORA_VAULT_PROGRAM_ADDRESS,
      mint: USDC_MINT_ADDRESS,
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

export async function getMeteoraVaultBalance(_walletAddress: string): Promise<number> {
  // The legacy endpoint `app.meteora.ag/api/vault/positions` returns 404 (it's not a public API).
  // Vault balances should be derived from the SDK or on-chain accounts. For DLMM liquidity
  // positions use `getAllUserLiquidityPositionsOnchain` / `fetchDlmmPositionsViaApi` from
  // `meteoraLiquidity.ts` instead.
  return 0;
}

export async function sendMeteoraVaultTransaction(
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
    console.error('[MeteoraVault] Transaction error:', error);
    return { success: false, error: error.message || 'Erro na transação' };
  }
}