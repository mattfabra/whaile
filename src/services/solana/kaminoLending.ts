/**
 * Kamino Finance Lending Service (Simple USDC)
 * Used by Renda Real / Moderado section.
 * Uses Kamino's real KTX API endpoints.
 */

import { Connection, PublicKey, VersionedTransaction } from '@solana/web3.js';

const KAMINO_MAIN_MARKET = '7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF';
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const KAMINO_API_BASE = 'https://api.kamino.finance';
const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

/**
 * Get USDC reserve address from Kamino metrics API.
 */
async function getUsdcReserveAddress(): Promise<string> {
  try {
    const res = await fetch(
      `${KAMINO_API_BASE}/kamino-market/${KAMINO_MAIN_MARKET}/reserves/metrics`
    );
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('Unexpected response');

    const usdcReserve = data.find(
      (r: any) => (r?.liquidityTokenMint || r?.liquidity?.mintPubkey) === USDC_MINT
    );
    if (!usdcReserve?.reserve) throw new Error('USDC reserve not found');
    return usdcReserve.reserve;
  } catch (e) {
    console.warn('[Kamino] Could not fetch USDC reserve address:', e);
    throw new Error('Não foi possível encontrar a reserva USDC no Kamino');
  }
}

/**
 * Build a deposit transaction for Kamino USDC lending via KTX API.
 */
export async function buildKaminoDepositTx(
  userPubkey: PublicKey,
  amountUsdc: number,
): Promise<VersionedTransaction> {
  const reserveAddress = await getUsdcReserveAddress();

  const response = await fetch(`${KAMINO_API_BASE}/ktx/klend/deposit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wallet: userPubkey.toBase58(),
      market: KAMINO_MAIN_MARKET,
      reserve: reserveAddress,
      amount: amountUsdc.toString(),
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`Erro ao preparar depósito: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const txBase64 = data?.transaction || data;
  if (typeof txBase64 !== 'string') throw new Error('Resposta inesperada da API Kamino');
  return VersionedTransaction.deserialize(Buffer.from(txBase64, 'base64'));
}

/**
 * Build a withdraw transaction from Kamino USDC lending via KTX API.
 */
export async function buildKaminoWithdrawTx(
  userPubkey: PublicKey,
  amountUsdc: number,
): Promise<VersionedTransaction> {
  const reserveAddress = await getUsdcReserveAddress();

  const response = await fetch(`${KAMINO_API_BASE}/ktx/klend/withdraw`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wallet: userPubkey.toBase58(),
      market: KAMINO_MAIN_MARKET,
      reserve: reserveAddress,
      amount: amountUsdc.toString(),
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`Erro ao preparar resgate: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const txBase64 = data?.transaction || data;
  if (typeof txBase64 !== 'string') throw new Error('Resposta inesperada da API Kamino');
  return VersionedTransaction.deserialize(Buffer.from(txBase64, 'base64'));
}

/**
 * Get user's deposited USDC balance in Kamino lending.
 */
export async function getKaminoBalance(walletAddress: string): Promise<number> {
  try {
    const response = await fetch(
      `${KAMINO_API_BASE}/kamino-market/${KAMINO_MAIN_MARKET}/obligations?wallet=${walletAddress}`
    );

    if (!response.ok) return 0;

    const data = await response.json();
    if (!data || !Array.isArray(data) || data.length === 0) return 0;

    for (const obligation of data) {
      if (obligation.deposits) {
        for (const deposit of obligation.deposits) {
          if (deposit.mintAddress === USDC_MINT) {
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
