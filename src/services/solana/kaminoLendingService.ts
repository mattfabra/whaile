/**
 * Kamino Lending Service — compatibility surface for KaminoLendingTab/KaminoBorrowTab.
 *
 * The RWA rebuild migrated USDC deposit/withdraw to the `kamino-ktx` edge function
 * (see `./kaminoKtx.ts`). The Lending/Borrow tabs still need their original surface
 * (multi-token reserves, prices, borrow/repay/collateral tx builders). This module
 * exposes that surface, delegating USDC deposit/withdraw to kamino-ktx and
 * providing safe stubs for the borrow operations until the borrow rebuild lands.
 */
import { Connection, PublicKey, VersionedTransaction } from '@solana/web3.js';
import {
  buildKaminoDeposit,
  buildKaminoWithdraw,
  sendSignedTx,
} from './kaminoKtx';

const SOLANA_RPC_URL =
  import.meta.env.VITE_SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=701d5521-920e-4e1f-81eb-6a1094eb85ef';

export interface KaminoTokenInfo {
  label: string;
  icon: string;
  mint: string;
  decimals: number;
}

export const KAMINO_TOKENS: Record<string, KaminoTokenInfo> = {
  USDC: { label: 'USDC', icon: '💵', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6 },
  USDT: { label: 'USDT', icon: '💵', mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6 },
  SOL:  { label: 'SOL',  icon: '◎',  mint: 'So11111111111111111111111111111111111111112', decimals: 9 },
};

export const LENDING_TOKENS = ['USDC', 'USDT', 'SOL'];
export const COLLATERAL_TOKENS = ['SOL', 'USDC'];
export const BORROWABLE_TOKENS = ['USDC', 'USDT'];

export interface KaminoReserveInfo {
  token: string;
  supplyApy: number;
  borrowApy: number;
  utilization: number;
  totalSupply: number;
  totalBorrow: number;
}

/** Reserve data — best-effort static fallback (Kamino REST is CORS-blocked in browser). */
export async function fetchKaminoReserves(): Promise<KaminoReserveInfo[]> {
  return LENDING_TOKENS.map(token => ({
    token,
    supplyApy: token === 'SOL' ? 4.2 : 8.5,
    borrowApy: token === 'SOL' ? 6.1 : 11.3,
    utilization: 0.7,
    totalSupply: 0,
    totalBorrow: 0,
  }));
}

/** Token USD prices — minimal mapping used by the lending UI. */
export async function fetchTokenPrices(): Promise<Record<string, number>> {
  try {
    const ids = ['solana', 'usd-coin', 'tether'];
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids.join(',')}&vs_currencies=usd`
    );
    if (!res.ok) throw new Error('cg failed');
    const json = await res.json();
    return {
      SOL: json.solana?.usd ?? 0,
      USDC: json['usd-coin']?.usd ?? 1,
      USDT: json.tether?.usd ?? 1,
    };
  } catch {
    return { SOL: 0, USDC: 1, USDT: 1 };
  }
}

export async function buildKaminoLendingDepositTx(
  wallet: PublicKey,
  token: string,
  amount: number,
): Promise<VersionedTransaction> {
  if (token !== 'USDC') {
    throw new Error(`Depósito de ${token} ainda não suportado nesta versão. Em breve.`);
  }
  return buildKaminoDeposit(wallet, amount);
}

export async function buildKaminoLendingWithdrawTx(
  wallet: PublicKey,
  token: string,
  amount: number,
): Promise<VersionedTransaction> {
  if (token !== 'USDC') {
    throw new Error(`Resgate de ${token} ainda não suportado nesta versão. Em breve.`);
  }
  return buildKaminoWithdraw(wallet, amount);
}

export async function sendKaminoLendingTransaction(
  signed: VersionedTransaction,
): Promise<{ success: boolean; txSignature?: string; error?: string }> {
  return sendSignedTx(signed);
}

/** Borrow flows are temporarily disabled while the borrow rebuild is in progress. */
const borrowUnavailable = (): never => {
  throw new Error('Funcionalidade de empréstimo (Borrow) em reconstrução. Em breve.');
};

export async function buildKaminoBorrowTx(
  _wallet: PublicKey, _token: string, _amount: number,
): Promise<VersionedTransaction> { return borrowUnavailable(); }

export async function buildKaminoRepayTx(
  _wallet: PublicKey, _token: string, _amount: number,
): Promise<VersionedTransaction> { return borrowUnavailable(); }

export async function buildKaminoCollateralDepositTx(
  _wallet: PublicKey, _token: string, _amount: number,
): Promise<VersionedTransaction> { return borrowUnavailable(); }

export function getConnection(): Connection {
  return new Connection(SOLANA_RPC_URL, 'confirmed');
}
