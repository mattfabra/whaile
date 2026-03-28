/**
 * Kamino Finance Lending & Borrowing Service
 * Integrates with Kamino's API on Solana for multi-asset lending/borrowing.
 */

import { Connection, PublicKey, VersionedTransaction } from '@solana/web3.js';

const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const KAMINO_MAIN_MARKET = '7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF';

// Token mints on Solana mainnet
export const KAMINO_TOKENS: Record<string, { mint: string; decimals: number; label: string; icon: string }> = {
  SOL: {
    mint: 'So11111111111111111111111111111111111111112',
    decimals: 9,
    label: 'SOL',
    icon: '◎',
  },
  USDC: {
    mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    decimals: 6,
    label: 'USDC',
    icon: '$',
  },
  USDT: {
    mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    decimals: 6,
    label: 'USDT',
    icon: '$',
  },
  BTC: {
    mint: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh',
    decimals: 8,
    label: 'Bitcoin',
    icon: '₿',
  },
  ETH: {
    mint: '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs',
    decimals: 8,
    label: 'Ethereum',
    icon: 'Ξ',
  },
};

// Collateral tokens available for borrowing
export const COLLATERAL_TOKENS = ['SOL', 'BTC', 'ETH'];
// Tokens available to borrow
export const BORROWABLE_TOKENS = ['USDC', 'USDT'];
// All lending tokens
export const LENDING_TOKENS = ['SOL', 'USDC', 'USDT', 'BTC'];

export interface KaminoReserveInfo {
  token: string;
  supplyApy: number;
  borrowApy: number;
  totalSupply: number;
  totalBorrow: number;
  availableLiquidity: number;
}

/**
 * Fetch APY data for all Kamino reserves via their public API
 */
export async function fetchKaminoReserves(): Promise<KaminoReserveInfo[]> {
  try {
    const response = await fetch(
      `https://api.kamino.finance/v2/lending/markets/${KAMINO_MAIN_MARKET}/reserves`
    );

    if (!response.ok) {
      console.warn('[Kamino] API returned', response.status);
      return getDefaultReserves();
    }

    const data = await response.json();
    if (!Array.isArray(data)) return getDefaultReserves();

    const reserves: KaminoReserveInfo[] = [];

    for (const reserve of data) {
      const mintAddress = reserve?.liquidity?.mintPubkey || reserve?.mintAddress || '';
      const tokenEntry = Object.entries(KAMINO_TOKENS).find(([_, t]) => t.mint === mintAddress);
      if (!tokenEntry) continue;

      const [tokenKey] = tokenEntry;
      const supplyApy = parseFloat(reserve?.supplyApy || reserve?.metrics?.supplyApy || '0') * 100;
      const borrowApy = parseFloat(reserve?.borrowApy || reserve?.metrics?.borrowApy || '0') * 100;

      reserves.push({
        token: tokenKey,
        supplyApy: isNaN(supplyApy) ? 0 : supplyApy,
        borrowApy: isNaN(borrowApy) ? 0 : borrowApy,
        totalSupply: parseFloat(reserve?.totalSupply || '0'),
        totalBorrow: parseFloat(reserve?.totalBorrow || '0'),
        availableLiquidity: parseFloat(reserve?.availableLiquidity || '0'),
      });
    }

    // Ensure all tokens we care about are present
    for (const token of [...LENDING_TOKENS, ...COLLATERAL_TOKENS]) {
      if (!reserves.find(r => r.token === token)) {
        const defaults = getDefaultReserves();
        const def = defaults.find(d => d.token === token);
        if (def) reserves.push(def);
      }
    }

    return reserves;
  } catch (error) {
    console.warn('[Kamino] Failed to fetch reserves:', error);
    return getDefaultReserves();
  }
}

function getDefaultReserves(): KaminoReserveInfo[] {
  return [
    { token: 'SOL', supplyApy: 3.0, borrowApy: 5.0, totalSupply: 0, totalBorrow: 0, availableLiquidity: 0 },
    { token: 'USDC', supplyApy: 8.0, borrowApy: 10.0, totalSupply: 0, totalBorrow: 0, availableLiquidity: 0 },
    { token: 'USDT', supplyApy: 7.0, borrowApy: 9.0, totalSupply: 0, totalBorrow: 0, availableLiquidity: 0 },
    { token: 'BTC', supplyApy: 2.0, borrowApy: 4.0, totalSupply: 0, totalBorrow: 0, availableLiquidity: 0 },
    { token: 'ETH', supplyApy: 2.5, borrowApy: 4.5, totalSupply: 0, totalBorrow: 0, availableLiquidity: 0 },
  ];
}

/**
 * Build a deposit transaction for Kamino lending.
 */
export async function buildKaminoLendingDepositTx(
  userPubkey: PublicKey,
  token: string,
  amount: number,
): Promise<VersionedTransaction> {
  const tokenInfo = KAMINO_TOKENS[token];
  if (!tokenInfo) throw new Error(`Token ${token} não suportado`);

  const amountLamports = Math.floor(amount * Math.pow(10, tokenInfo.decimals));

  const response = await fetch('https://api.kamino.finance/v2/lending/deposit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      market: KAMINO_MAIN_MARKET,
      reserve: tokenInfo.mint,
      amount: amountLamports,
      owner: userPubkey.toBase58(),
    }),
  });

  if (!response.ok) throw new Error('Erro ao preparar depósito');

  const { transaction: txBase64 } = await response.json();
  return VersionedTransaction.deserialize(Buffer.from(txBase64, 'base64'));
}

/**
 * Build a withdraw transaction from Kamino lending.
 */
export async function buildKaminoLendingWithdrawTx(
  userPubkey: PublicKey,
  token: string,
  amount: number,
): Promise<VersionedTransaction> {
  const tokenInfo = KAMINO_TOKENS[token];
  if (!tokenInfo) throw new Error(`Token ${token} não suportado`);

  const amountLamports = Math.floor(amount * Math.pow(10, tokenInfo.decimals));

  const response = await fetch('https://api.kamino.finance/v2/lending/withdraw', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      market: KAMINO_MAIN_MARKET,
      reserve: tokenInfo.mint,
      amount: amountLamports,
      owner: userPubkey.toBase58(),
    }),
  });

  if (!response.ok) throw new Error('Erro ao preparar resgate');

  const { transaction: txBase64 } = await response.json();
  return VersionedTransaction.deserialize(Buffer.from(txBase64, 'base64'));
}

/**
 * Build a borrow transaction from Kamino.
 */
export async function buildKaminoBorrowTx(
  userPubkey: PublicKey,
  borrowToken: string,
  amount: number,
): Promise<VersionedTransaction> {
  const tokenInfo = KAMINO_TOKENS[borrowToken];
  if (!tokenInfo) throw new Error(`Token ${borrowToken} não suportado`);

  const amountLamports = Math.floor(amount * Math.pow(10, tokenInfo.decimals));

  const response = await fetch('https://api.kamino.finance/v2/lending/borrow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      market: KAMINO_MAIN_MARKET,
      reserve: tokenInfo.mint,
      amount: amountLamports,
      owner: userPubkey.toBase58(),
    }),
  });

  if (!response.ok) throw new Error('Erro ao preparar empréstimo');

  const { transaction: txBase64 } = await response.json();
  return VersionedTransaction.deserialize(Buffer.from(txBase64, 'base64'));
}

/**
 * Build a repay transaction for Kamino.
 */
export async function buildKaminoRepayTx(
  userPubkey: PublicKey,
  token: string,
  amount: number,
): Promise<VersionedTransaction> {
  const tokenInfo = KAMINO_TOKENS[token];
  if (!tokenInfo) throw new Error(`Token ${token} não suportado`);

  const amountLamports = Math.floor(amount * Math.pow(10, tokenInfo.decimals));

  const response = await fetch('https://api.kamino.finance/v2/lending/repay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      market: KAMINO_MAIN_MARKET,
      reserve: tokenInfo.mint,
      amount: amountLamports,
      owner: userPubkey.toBase58(),
    }),
  });

  if (!response.ok) throw new Error('Erro ao preparar pagamento');

  const { transaction: txBase64 } = await response.json();
  return VersionedTransaction.deserialize(Buffer.from(txBase64, 'base64'));
}

/**
 * Send and confirm a signed Kamino transaction.
 */
export async function sendKaminoLendingTransaction(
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

/**
 * Fetch current token prices in USD
 */
export async function fetchTokenPrices(): Promise<Record<string, number>> {
  try {
    const ids = 'solana,usd-coin,tether,bitcoin,ethereum';
    const res = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd`);
    const data = await res.json();
    return {
      SOL: data?.solana?.usd || 150,
      USDC: data?.['usd-coin']?.usd || 1,
      USDT: data?.tether?.usd || 1,
      BTC: data?.bitcoin?.usd || 60000,
      ETH: data?.ethereum?.usd || 3000,
    };
  } catch {
    return { SOL: 150, USDC: 1, USDT: 1, BTC: 60000, ETH: 3000 };
  }
}
