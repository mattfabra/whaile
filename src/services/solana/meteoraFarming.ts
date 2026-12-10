import { Connection, PublicKey, Transaction, sendAndConfirmTransaction } from '@solana/web3.js';
import { BN } from 'bn.js';
import DLMM, { StrategyType } from '@meteora-ag/dlmm';

// Meteora DLMM pool addresses (mainnet) — most liquid, verified pairs.
// IMPORTANT: these MUST match real on-chain LB Pair accounts. Stale/invalid
// addresses cause "LB Pair account ... not found" errors that pollute the console
// and break the aggregation pipeline.
const DLMM_POOLS = {
  'SOL/USDC': {
    address: 'BGm1tav58oGcsQJehL9WXBFXF7D27vZsKefj4xJKD5Y',
    tokenA: { symbol: 'SOL', mint: 'So11111111111111111111111111111111111111112', decimals: 9 },
    tokenB: { symbol: 'USDC', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6 },
  },
  'SOL/USDT': {
    // Mesmo LB pair verificado da aba Liquidez (FPXNPrY…) — o endereço antigo
    // 5DxCxFn… era SOL + memecoin pump.fun, não USDT.
    address: 'FPXNPrY6m3JKxiLsPxrgmq83txm7MjR6HbcmuagHDkHm',
    tokenA: { symbol: 'SOL', mint: 'So11111111111111111111111111111111111111112', decimals: 9 },
    tokenB: { symbol: 'USDT', mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6 },
  },
  'USDT/USDC': {
    address: 'ARwi1S4DaiTG5DX7S4M4ZsrXqpMD1MrTmbu9ue2tpmEq',
    tokenA: { symbol: 'USDT', mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6 },
    tokenB: { symbol: 'USDC', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6 },
  },
} as const;

export type PoolKey = keyof typeof DLMM_POOLS;

export interface FarmingPoolInfo {
  key: PoolKey;
  name: string;
  address: string;
  tokenA: { symbol: string; mint: string; decimals: number };
  tokenB: { symbol: string; mint: string; decimals: number };
  estimatedApy: number;
  tvl: number | null;
  feeRate: number | null;
  activeBinId: number | null;
}

export interface UserPositionValue {
  totalTokenA: number;
  totalTokenB: number;
}

import { getSolanaConnection } from './rpc';

function getConnection(): Connection {
  // Use centralized Helius RPC — never fall back to public mainnet (403 / rate-limit).
  return getSolanaConnection();
}

// Cache DLMM instances to avoid re-creating
const dlmmCache: Record<string, DLMM> = {};

async function getDlmmPool(poolKey: PoolKey): Promise<DLMM> {
  if (dlmmCache[poolKey]) return dlmmCache[poolKey];

  const pool = DLMM_POOLS[poolKey];
  const connection = getConnection();
  const dlmmPool = await DLMM.create(connection, new PublicKey(pool.address));
  dlmmCache[poolKey] = dlmmPool;
  return dlmmPool;
}

// Module-scope cache for pool info (TTL 60s)
const POOLS_INFO_TTL_MS = 60_000;
let poolsInfoCache: { data: FarmingPoolInfo[]; timestamp: number } | null = null;

// Safety buffer for the 2-step Cofres flow (zap-in swap + addLiquidity).
// Higher than the simpler liquidity flow because of the extra Jupiter swap leg.
export const FARMING_SOL_BUFFER = 0.08;

export function invalidatePoolsInfoCache() {
  poolsInfoCache = null;
}

/**
 * Build static skeleton (no RPC) — useful for instant first paint.
 * APY starts as 0 ("Calculando...") and is filled by per-pool RPC fetches.
 */
export function getPoolsInfoSkeleton(): FarmingPoolInfo[] {
  return Object.entries(DLMM_POOLS).map(([key, pool]) => {
    const poolKey = key as PoolKey;
    return {
      key: poolKey,
      name: key,
      address: pool.address,
      tokenA: pool.tokenA,
      tokenB: pool.tokenB,
      estimatedApy: 0,
      tvl: null,
      feeRate: null,
      activeBinId: null,
    };
  });
}

async function fetchPoolInfoSingle(poolKey: PoolKey): Promise<FarmingPoolInfo> {
  const pool = DLMM_POOLS[poolKey];
  let estimatedApy = 0;
  let feeRate: number | null = null;
  let activeBinId: number | null = null;

  try {
    const dlmmPool = await getDlmmPool(poolKey);
    const activeBin = await dlmmPool.getActiveBin();
    activeBinId = activeBin.binId;
    const lbPair = dlmmPool.lbPair;
    feeRate = lbPair.parameters.baseFactor / 10000;
    // Honest fallback: feeRate * 365 superestima muito (assume 100% turnover diário).
    // Sem volume real, marcamos como 0 ("Rendimento variável" na UI).
    estimatedApy = 0;
    console.log(`[MeteoraFarming] ${poolKey}: activeBin=${activeBinId}, feeRate=${feeRate}`);
  } catch (err) {
    console.warn(`[MeteoraFarming] Failed to fetch on-chain data for ${poolKey}:`, err);
    estimatedApy = 0;
  }

  return {
    key: poolKey,
    name: poolKey,
    address: pool.address,
    tokenA: pool.tokenA,
    tokenB: pool.tokenB,
    estimatedApy,
    tvl: null,
    feeRate,
    activeBinId,
  };
}

export async function getPoolsInfo(): Promise<FarmingPoolInfo[]> {
  if (poolsInfoCache && Date.now() - poolsInfoCache.timestamp < POOLS_INFO_TTL_MS) {
    return poolsInfoCache.data;
  }

  const keys = Object.keys(DLMM_POOLS) as PoolKey[];
  const results = await Promise.all(keys.map(fetchPoolInfoSingle));
  poolsInfoCache = { data: results, timestamp: Date.now() };
  return results;
}

/**
 * Fetch each pool independently and notify per-pool as they resolve.
 * Returns a Promise that resolves when all are done.
 */
export async function fetchPoolsIncremental(
  onPool: (pool: FarmingPoolInfo) => void
): Promise<FarmingPoolInfo[]> {
  if (poolsInfoCache && Date.now() - poolsInfoCache.timestamp < POOLS_INFO_TTL_MS) {
    poolsInfoCache.data.forEach(onPool);
    return poolsInfoCache.data;
  }

  const keys = Object.keys(DLMM_POOLS) as PoolKey[];
  const results = await Promise.all(
    keys.map(async (k) => {
      const info = await fetchPoolInfoSingle(k);
      onPool(info);
      return info;
    })
  );
  poolsInfoCache = { data: results, timestamp: Date.now() };
  return results;
}

export async function addLiquidity(
  signTransaction: (tx: Transaction) => Promise<Transaction>,
  walletAddress: string,
  poolKey: PoolKey,
  amountA: number,
  amountB: number
): Promise<{ success: boolean; txHash?: string; error?: string }> {
  try {
    const pool = DLMM_POOLS[poolKey];
    const connection = getConnection();
    const userPubkey = new PublicKey(walletAddress);

    console.log(`[MeteoraFarming] Adding liquidity to ${poolKey}: ${amountA} ${pool.tokenA.symbol} + ${amountB} ${pool.tokenB.symbol}`);

    const dlmmPool = await getDlmmPool(poolKey);
    const activeBin = await dlmmPool.getActiveBin();

    // Convert amounts to lamports/smallest unit
    const amountALamports = new BN(Math.floor(amountA * 10 ** pool.tokenA.decimals));
    const amountBLamports = new BN(Math.floor(amountB * 10 ** pool.tokenB.decimals));

    // Create position with ±10 bins around active bin using Spot strategy
    const TOTAL_RANGE_INTERVAL = 10;
    const minBinId = activeBin.binId - TOTAL_RANGE_INTERVAL;
    const maxBinId = activeBin.binId + TOTAL_RANGE_INTERVAL;

    const createPositionTx = await dlmmPool.initializePositionAndAddLiquidityByStrategy({
      positionPubKey: PublicKey.unique(),
      user: userPubkey,
      totalXAmount: amountALamports,
      totalYAmount: amountBLamports,
      strategy: {
        maxBinId,
        minBinId,
        strategyType: StrategyType.Spot,
      },
    });

    // Sign the transaction via Privy
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');

    // Handle single or multiple transactions
    const transactions = Array.isArray(createPositionTx) ? createPositionTx : [createPositionTx];
    let lastTxHash = '';

    for (const tx of transactions) {
      tx.recentBlockhash = blockhash;
      tx.feePayer = userPubkey;

      const signedTx = await signTransaction(tx);
      const rawTx = signedTx.serialize();
      const txHash = await connection.sendRawTransaction(rawTx, {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
      });

      await connection.confirmTransaction({
        signature: txHash,
        blockhash,
        lastValidBlockHeight,
      }, 'confirmed');

      lastTxHash = txHash;
      console.log(`[MeteoraFarming] Transaction confirmed: ${txHash}`);
    }

    return { success: true, txHash: lastTxHash };
  } catch (error: any) {
    console.error('[MeteoraFarming] Add liquidity error:', error);
    return { success: false, error: error.message || 'Falha ao depositar' };
  }
}

export async function removeLiquidity(
  signTransaction: (tx: Transaction) => Promise<Transaction>,
  walletAddress: string,
  poolKey: PoolKey
): Promise<{ success: boolean; txHash?: string; error?: string }> {
  try {
    const connection = getConnection();
    const userPubkey = new PublicKey(walletAddress);

    console.log(`[MeteoraFarming] Removing liquidity from ${poolKey}`);

    const dlmmPool = await getDlmmPool(poolKey);

    // Get user positions for this pool
    const { userPositions } = await dlmmPool.getPositionsByUserAndLbPair(userPubkey);

    if (!userPositions || userPositions.length === 0) {
      return { success: false, error: 'Nenhuma posição encontrada neste grupo' };
    }

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    let lastTxHash = '';

    for (const position of userPositions) {
      const binData = position.positionData.positionBinData;
      if (!binData || binData.length === 0) continue;

      const sortedBinIds = binData.map((bin: any) => bin.binId).sort((a: number, b: number) => a - b);
      const fromBinId = sortedBinIds[0];
      const toBinId = sortedBinIds[sortedBinIds.length - 1];

      const removeTxs = await dlmmPool.removeLiquidity({
        position: position.publicKey,
        user: userPubkey,
        fromBinId,
        toBinId,
        bps: new BN(10000), // 100%
        shouldClaimAndClose: true,
      });

      const txArray = Array.isArray(removeTxs) ? removeTxs : [removeTxs];

      for (const tx of txArray) {
        tx.recentBlockhash = blockhash;
        tx.feePayer = userPubkey;

        const signedTx = await signTransaction(tx);
        const rawTx = signedTx.serialize();
        const txHash = await connection.sendRawTransaction(rawTx, {
          skipPreflight: false,
          preflightCommitment: 'confirmed',
        });

        await connection.confirmTransaction({
          signature: txHash,
          blockhash,
          lastValidBlockHeight,
        }, 'confirmed');

        lastTxHash = txHash;
        console.log(`[MeteoraFarming] Remove tx confirmed: ${txHash}`);
      }
    }

    return { success: true, txHash: lastTxHash };
  } catch (error: any) {
    console.error('[MeteoraFarming] Remove liquidity error:', error);
    return { success: false, error: error.message || 'Falha ao resgatar' };
  }
}

/**
 * Fetch the current on-chain value of a user's positions in a specific pool.
 * Returns token amounts in human-readable units.
 */
export async function getUserPositionValue(
  walletAddress: string,
  poolKey: PoolKey
): Promise<UserPositionValue | null> {
  try {
    const pool = DLMM_POOLS[poolKey];
    const userPubkey = new PublicKey(walletAddress);
    const dlmmPool = await getDlmmPool(poolKey);

    const { userPositions } = await dlmmPool.getPositionsByUserAndLbPair(userPubkey);

    if (!userPositions || userPositions.length === 0) return null;

    let totalTokenA = 0;
    let totalTokenB = 0;

    for (const position of userPositions) {
      for (const binData of position.positionData.positionBinData) {
        totalTokenA += Number(binData.positionXAmount) / 10 ** pool.tokenA.decimals;
        totalTokenB += Number(binData.positionYAmount) / 10 ** pool.tokenB.decimals;
      }
    }

    return { totalTokenA, totalTokenB };
  } catch (err) {
    console.warn(`[MeteoraFarming] Failed to get position value for ${poolKey}:`, err);
    return null;
  }
}

/**
 * Claim fees from user positions (used during auto-compound).
 */
export async function claimFees(
  signTransaction: (tx: Transaction) => Promise<Transaction>,
  walletAddress: string,
  poolKey: PoolKey
): Promise<{ success: boolean; txHash?: string; claimedA: number; claimedB: number; error?: string }> {
  try {
    const pool = DLMM_POOLS[poolKey];
    const connection = getConnection();
    const userPubkey = new PublicKey(walletAddress);
    const dlmmPool = await getDlmmPool(poolKey);

    const { userPositions } = await dlmmPool.getPositionsByUserAndLbPair(userPubkey);

    if (!userPositions || userPositions.length === 0) {
      return { success: false, claimedA: 0, claimedB: 0, error: 'Nenhuma posição encontrada' };
    }

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    let lastTxHash = '';
    let totalClaimedA = 0;
    let totalClaimedB = 0;

    for (const position of userPositions) {
      // Sum up fee amounts from position data
      const feeX = position.positionData.feeX ? Number(position.positionData.feeX) / 10 ** pool.tokenA.decimals : 0;
      const feeY = position.positionData.feeY ? Number(position.positionData.feeY) / 10 ** pool.tokenB.decimals : 0;

      if (feeX <= 0 && feeY <= 0) continue;

      const claimTx = await dlmmPool.claimAllRewards({
        owner: userPubkey,
        positions: [position],
      });

      const txArray = Array.isArray(claimTx) ? claimTx : [claimTx];

      for (const tx of txArray) {
        tx.recentBlockhash = blockhash;
        tx.feePayer = userPubkey;

        const signedTx = await signTransaction(tx);
        const rawTx = signedTx.serialize();
        const txHash = await connection.sendRawTransaction(rawTx, {
          skipPreflight: false,
          preflightCommitment: 'confirmed',
        });

        await connection.confirmTransaction({
          signature: txHash,
          blockhash,
          lastValidBlockHeight,
        }, 'confirmed');

        lastTxHash = txHash;
      }

      totalClaimedA += feeX;
      totalClaimedB += feeY;
    }

    return { success: true, txHash: lastTxHash, claimedA: totalClaimedA, claimedB: totalClaimedB };
  } catch (error: any) {
    console.error('[MeteoraFarming] Claim fees error:', error);
    return { success: false, claimedA: 0, claimedB: 0, error: error.message || 'Falha ao coletar rendimentos' };
  }
}

export function getPoolByKey(poolKey: PoolKey) {
  return DLMM_POOLS[poolKey];
}

export const POOL_KEYS: PoolKey[] = Object.keys(DLMM_POOLS) as PoolKey[];
