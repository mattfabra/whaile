/**
 * Kamino Finance Lending & Borrowing Service
 * Uses Kamino's real KTX API endpoints on Solana mainnet.
 */

import { Connection, PublicKey, VersionedTransaction } from '@solana/web3.js';

const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const KAMINO_MAIN_MARKET = '7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF';
const KAMINO_API_BASE = 'https://api.kamino.finance';

// Token mints on Solana mainnet
export const KAMINO_TOKENS: Record<string, { mint: string; decimals: number; label: string; icon: string }> = {
  SOL: { mint: 'So11111111111111111111111111111111111111112', decimals: 9, label: 'SOL', icon: '◎' },
  USDC: { mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6, label: 'USDC', icon: '$' },
  USDT: { mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6, label: 'USDT', icon: '$' },
  BTC: { mint: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh', decimals: 8, label: 'Bitcoin', icon: '₿' },
  ETH: { mint: '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs', decimals: 8, label: 'Ethereum', icon: 'Ξ' },
};

export const COLLATERAL_TOKENS = ['SOL', 'BTC', 'ETH'];
export const BORROWABLE_TOKENS = ['USDC', 'USDT'];
export const LENDING_TOKENS = ['SOL', 'USDC', 'USDT', 'BTC'];

export interface KaminoReserveInfo {
  token: string;
  reserveAddress: string;
  supplyApy: number;
  borrowApy: number;
  totalSupply: number;
  totalBorrow: number;
  availableLiquidity: number;
}

// ─── Reserve Address Cache ───────────────────────────────────────────────
let reserveCache: KaminoReserveInfo[] | null = null;
let reserveCacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Fetch reserve metrics from Kamino's real API and cache them.
 */
export async function fetchKaminoReserves(): Promise<KaminoReserveInfo[]> {
  if (reserveCache && Date.now() - reserveCacheTime < CACHE_TTL) {
    return reserveCache;
  }

  try {
    const response = await fetch(
      `${KAMINO_API_BASE}/kamino-market/${KAMINO_MAIN_MARKET}/reserves/metrics`
    );

    if (!response.ok) {
      console.warn('[Kamino] Metrics API returned', response.status);
      return getDefaultReserves();
    }

    const data = await response.json();
    if (!Array.isArray(data)) return getDefaultReserves();

    const reserves: KaminoReserveInfo[] = [];

    for (const reserve of data) {
      const mintAddress = reserve?.liquidityTokenMint || reserve?.liquidity?.mintPubkey || '';
      const tokenEntry = Object.entries(KAMINO_TOKENS).find(([_, t]) => t.mint === mintAddress);
      if (!tokenEntry) continue;

      const [tokenKey] = tokenEntry;
      const reserveAddress = reserve?.reserve || reserve?.address || '';
      const supplyApy = parseFloat(reserve?.supplyApy || reserve?.metrics?.supplyApy || '0') * 100;
      const borrowApy = parseFloat(reserve?.borrowApy || reserve?.metrics?.borrowApy || '0') * 100;

      reserves.push({
        token: tokenKey,
        reserveAddress,
        supplyApy: isNaN(supplyApy) ? 0 : supplyApy,
        borrowApy: isNaN(borrowApy) ? 0 : borrowApy,
        totalSupply: parseFloat(reserve?.totalSupply || '0'),
        totalBorrow: parseFloat(reserve?.totalBorrow || '0'),
        availableLiquidity: parseFloat(reserve?.availableLiquidity || '0'),
      });
    }

    // Fill missing tokens with defaults
    for (const token of [...new Set([...LENDING_TOKENS, ...COLLATERAL_TOKENS])]) {
      if (!reserves.find(r => r.token === token)) {
        const defaults = getDefaultReserves();
        const def = defaults.find(d => d.token === token);
        if (def) reserves.push(def);
      }
    }

    reserveCache = reserves;
    reserveCacheTime = Date.now();
    return reserves;
  } catch (error) {
    console.warn('[Kamino] Failed to fetch reserves:', error);
    return getDefaultReserves();
  }
}

function getDefaultReserves(): KaminoReserveInfo[] {
  return [
    { token: 'SOL', reserveAddress: '', supplyApy: 3.0, borrowApy: 5.0, totalSupply: 0, totalBorrow: 0, availableLiquidity: 0 },
    { token: 'USDC', reserveAddress: '', supplyApy: 8.0, borrowApy: 10.0, totalSupply: 0, totalBorrow: 0, availableLiquidity: 0 },
    { token: 'USDT', reserveAddress: '', supplyApy: 7.0, borrowApy: 9.0, totalSupply: 0, totalBorrow: 0, availableLiquidity: 0 },
    { token: 'BTC', reserveAddress: '', supplyApy: 2.0, borrowApy: 4.0, totalSupply: 0, totalBorrow: 0, availableLiquidity: 0 },
    { token: 'ETH', reserveAddress: '', supplyApy: 2.5, borrowApy: 4.5, totalSupply: 0, totalBorrow: 0, availableLiquidity: 0 },
  ];
}

/**
 * Get the reserve address for a token (from cache or fetch).
 */
async function getReserveAddress(token: string): Promise<string> {
  const reserves = await fetchKaminoReserves();
  const reserve = reserves.find(r => r.token === token);
  if (!reserve?.reserveAddress) {
    throw new Error(`Endereço da reserva não encontrado para ${KAMINO_TOKENS[token]?.label || token}`);
  }
  return reserve.reserveAddress;
}

/**
 * Convert amount to decimal string for Kamino API.
 */
function toDecimalString(amount: number, _token: string): string {
  return amount.toString();
}

// ─── Transaction Builders (KTX API) ─────────────────────────────────────

/**
 * Build a deposit transaction via Kamino KTX API.
 */
export async function buildKaminoLendingDepositTx(
  userPubkey: PublicKey,
  token: string,
  amount: number,
): Promise<VersionedTransaction> {
  const tokenInfo = KAMINO_TOKENS[token];
  if (!tokenInfo) throw new Error(`Token ${token} não suportado`);

  const reserveAddress = await getReserveAddress(token);

  const response = await fetch(`${KAMINO_API_BASE}/ktx/klend/deposit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wallet: userPubkey.toBase58(),
      market: KAMINO_MAIN_MARKET,
      reserve: reserveAddress,
      amount: toDecimalString(amount, token),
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
 * Build a withdraw transaction via Kamino KTX API.
 */
export async function buildKaminoLendingWithdrawTx(
  userPubkey: PublicKey,
  token: string,
  amount: number,
): Promise<VersionedTransaction> {
  const tokenInfo = KAMINO_TOKENS[token];
  if (!tokenInfo) throw new Error(`Token ${token} não suportado`);

  const reserveAddress = await getReserveAddress(token);

  const response = await fetch(`${KAMINO_API_BASE}/ktx/klend/withdraw`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wallet: userPubkey.toBase58(),
      market: KAMINO_MAIN_MARKET,
      reserve: reserveAddress,
      amount: toDecimalString(amount, token),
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
 * Build a borrow transaction via Kamino KTX API.
 */
export async function buildKaminoBorrowTx(
  userPubkey: PublicKey,
  borrowToken: string,
  amount: number,
): Promise<VersionedTransaction> {
  const tokenInfo = KAMINO_TOKENS[borrowToken];
  if (!tokenInfo) throw new Error(`Token ${borrowToken} não suportado`);

  const reserveAddress = await getReserveAddress(borrowToken);

  const response = await fetch(`${KAMINO_API_BASE}/ktx/klend/borrow`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wallet: userPubkey.toBase58(),
      market: KAMINO_MAIN_MARKET,
      reserve: reserveAddress,
      amount: toDecimalString(amount, borrowToken),
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`Erro ao preparar empréstimo: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const txBase64 = data?.transaction || data;
  if (typeof txBase64 !== 'string') throw new Error('Resposta inesperada da API Kamino');
  return VersionedTransaction.deserialize(Buffer.from(txBase64, 'base64'));
}

/**
 * Build a repay transaction via Kamino KTX API.
 */
export async function buildKaminoRepayTx(
  userPubkey: PublicKey,
  token: string,
  amount: number,
): Promise<VersionedTransaction> {
  const tokenInfo = KAMINO_TOKENS[token];
  if (!tokenInfo) throw new Error(`Token ${token} não suportado`);

  const reserveAddress = await getReserveAddress(token);

  const response = await fetch(`${KAMINO_API_BASE}/ktx/klend/repay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wallet: userPubkey.toBase58(),
      market: KAMINO_MAIN_MARKET,
      reserve: reserveAddress,
      amount: toDecimalString(amount, token),
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`Erro ao preparar pagamento: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const txBase64 = data?.transaction || data;
  if (typeof txBase64 !== 'string') throw new Error('Resposta inesperada da API Kamino');
  return VersionedTransaction.deserialize(Buffer.from(txBase64, 'base64'));
}

/**
 * Build a collateral deposit transaction (same as lending deposit, used in borrow flow).
 */
export async function buildKaminoCollateralDepositTx(
  userPubkey: PublicKey,
  collateralToken: string,
  amount: number,
): Promise<VersionedTransaction> {
  return buildKaminoLendingDepositTx(userPubkey, collateralToken, amount);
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
 * Fetch current token prices in USD.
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
