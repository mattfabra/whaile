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
  buildKaminoBorrow,
  buildKaminoRepay,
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

/** Reserve data — usa APY ao vivo via edge `apy-rates` (Kamino API); cai em
 *  fallback estático quando a rota falha. */
export async function fetchKaminoReserves(): Promise<KaminoReserveInfo[]> {
  let live: { usdc?: number; usdt?: number; sol?: number } = {};
  try {
    const { getLiveApyRates } = await import('@/hooks/useLiveApyRates');
    const r = await getLiveApyRates();
    live = { usdc: r.lending.usdc, usdt: r.lending.usdt, sol: r.lending.sol };
  } catch { /* fallback abaixo */ }
  const fallback: Record<string, number> = { USDC: 8.5, USDT: 8.5, SOL: 4.2 };
  return LENDING_TOKENS.map(token => ({
    token,
    supplyApy:
      token === 'USDC' ? (live.usdc ?? fallback.USDC) :
      token === 'USDT' ? (live.usdt ?? fallback.USDT) :
      (live.sol ?? fallback.SOL),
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
  return buildKaminoDeposit(wallet, amount, token);
}

export async function buildKaminoLendingWithdrawTx(
  wallet: PublicKey,
  token: string,
  amount: number | 'all',
): Promise<VersionedTransaction> {
  return buildKaminoWithdraw(wallet, amount, token);
}

export async function sendKaminoLendingTransaction(
  signed: VersionedTransaction,
): Promise<{ success: boolean; txSignature?: string; error?: string }> {
  return sendSignedTx(signed);
}



/**
 * Borrow / Repay — via Kamino KTX edge function.
 * Colateral é o próprio depósito (Kamino lend trata supply como colateral).
 * Para usar SOL/USDC como garantia, o usuário deposita via lending; depois
 * pega emprestado USDC ou USDT contra esse colateral.
 */
export async function buildKaminoBorrowTx(
  wallet: PublicKey, token: string, amount: number,
): Promise<VersionedTransaction> {
  return buildKaminoBorrow(wallet, amount, token);
}

export async function buildKaminoRepayTx(
  wallet: PublicKey, token: string, amount: number | 'all',
): Promise<VersionedTransaction> {
  return buildKaminoRepay(wallet, amount, token);
}

/** Depositar colateral = depositar no lending (mesmo endpoint Kamino). */
export async function buildKaminoCollateralDepositTx(
  wallet: PublicKey, token: string, amount: number,
): Promise<VersionedTransaction> {
  return buildKaminoDeposit(wallet, amount, token);
}

export function getConnection(): Connection {
  return new Connection(SOLANA_RPC_URL, 'confirmed');
}

