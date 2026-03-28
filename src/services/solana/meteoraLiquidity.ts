import { Connection, PublicKey, Transaction } from '@solana/web3.js';
import { BN } from 'bn.js';
import DLMM, { StrategyType } from '@meteora-ag/dlmm';

/**
 * Meteora DLMM Liquidity Service
 * Provides liquidity pool pairs for the Liquidity tab (separate from Farming).
 */

// Token mints on Solana mainnet
const TOKEN_MINTS = {
  SOL: 'So11111111111111111111111111111111111111112',
  USDC: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  USDT: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
  WBTC: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh',
  WETH: '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs',
} as const;

// DLMM pool addresses (most liquid mainnet pools)
const LIQUIDITY_POOLS = {
  'SOL/USDT': {
    address: 'HWg7yB3C1BnmTKFMtiLMnsMEhbzSJbBsyEF3rDHpVbEV',
    tokenA: { symbol: 'SOL', displayName: 'SOL', mint: TOKEN_MINTS.SOL, decimals: 9 },
    tokenB: { symbol: 'USDT', displayName: 'USDT', mint: TOKEN_MINTS.USDT, decimals: 6 },
  },
  'SOL/USDC': {
    address: 'BVRbyLy6MCEq24cJFGE1mNbEpbh2KhJnaZLraKYqw4dC',
    tokenA: { symbol: 'SOL', displayName: 'SOL', mint: TOKEN_MINTS.SOL, decimals: 9 },
    tokenB: { symbol: 'USDC', displayName: 'USDC', mint: TOKEN_MINTS.USDC, decimals: 6 },
  },
  'USDT/USDC': {
    address: 'ARwi1S4DaiTG5DX7S4M4ZsrXqpMD1MrTmbu9ue2tpmEq',
    tokenA: { symbol: 'USDT', displayName: 'USDT', mint: TOKEN_MINTS.USDT, decimals: 6 },
    tokenB: { symbol: 'USDC', displayName: 'USDC', mint: TOKEN_MINTS.USDC, decimals: 6 },
  },
  'Bitcoin/USDC': {
    address: 'GTWJXE6874pHfKo5cTNCaSDtW9M8FH3xsmWxmBkpMdsB',
    tokenA: { symbol: 'WBTC', displayName: 'Bitcoin', mint: TOKEN_MINTS.WBTC, decimals: 8 },
    tokenB: { symbol: 'USDC', displayName: 'USDC', mint: TOKEN_MINTS.USDC, decimals: 6 },
  },
  'Bitcoin/SOL': {
    address: 'JCKWzC4LTd2eVbjGo4zKSJuGnxtzgkPMiQSYzP63z5Lp',
    tokenA: { symbol: 'WBTC', displayName: 'Bitcoin', mint: TOKEN_MINTS.WBTC, decimals: 8 },
    tokenB: { symbol: 'SOL', displayName: 'SOL', mint: TOKEN_MINTS.SOL, decimals: 9 },
  },
  'Ethereum/USDC': {
    address: 'EpZqh2vJGmKq41izZZKZaxqGuHj7HgFvTp2uSuc2zHdq',
    tokenA: { symbol: 'WETH', displayName: 'Ethereum', mint: TOKEN_MINTS.WETH, decimals: 8 },
    tokenB: { symbol: 'USDC', displayName: 'USDC', mint: TOKEN_MINTS.USDC, decimals: 6 },
  },
  'Ethereum/SOL': {
    address: '3TsQferYmknRUt635rcckgoBkZiHy6ArcrqSStWGx8fD',
    tokenA: { symbol: 'WETH', displayName: 'Ethereum', mint: TOKEN_MINTS.WETH, decimals: 8 },
    tokenB: { symbol: 'SOL', displayName: 'SOL', mint: TOKEN_MINTS.SOL, decimals: 9 },
  },
} as const;

export type LiquidityPoolKey = keyof typeof LIQUIDITY_POOLS;
export const LIQUIDITY_POOL_KEYS: LiquidityPoolKey[] = Object.keys(LIQUIDITY_POOLS) as LiquidityPoolKey[];

export interface LiquidityPoolInfo {
  key: LiquidityPoolKey;
  name: string;
  address: string;
  tokenA: { symbol: string; displayName: string; mint: string; decimals: number };
  tokenB: { symbol: string; displayName: string; mint: string; decimals: number };
  estimatedApy: number;
  tvl: number | null;
  feeRate: number | null;
  activeBinId: number | null;
  available: boolean;
}

export interface LiquidityPositionValue {
  totalTokenA: number;
  totalTokenB: number;
}

function getConnection(): Connection {
  const rpcUrl = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
  return new Connection(rpcUrl, 'confirmed');
}

const dlmmCache: Record<string, DLMM> = {};

async function getDlmmPool(poolKey: LiquidityPoolKey): Promise<DLMM> {
  if (dlmmCache[poolKey]) return dlmmCache[poolKey];

  const pool = LIQUIDITY_POOLS[poolKey];
  const connection = getConnection();
  const dlmmPool = await DLMM.create(connection, new PublicKey(pool.address));
  dlmmCache[poolKey] = dlmmPool;
  return dlmmPool;
}

// Default APY estimates for fallback
const DEFAULT_APY: Record<string, number> = {
  'SOL/USDT': 15.2,
  'SOL/USDC': 18.5,
  'USDT/USDC': 8.7,
  'Bitcoin/USDC': 12.3,
  'Bitcoin/SOL': 14.8,
  'Ethereum/USDC': 11.5,
  'Ethereum/SOL': 13.2,
};

export async function getLiquidityPoolsInfo(): Promise<LiquidityPoolInfo[]> {
  const pools: LiquidityPoolInfo[] = [];

  for (const [key, pool] of Object.entries(LIQUIDITY_POOLS)) {
    const poolKey = key as LiquidityPoolKey;
    let estimatedApy = DEFAULT_APY[key] || 10;
    let tvl: number | null = null;
    let feeRate: number | null = null;
    let activeBinId: number | null = null;
    let available = true;

    try {
      const dlmmPool = await getDlmmPool(poolKey);
      const activeBin = await dlmmPool.getActiveBin();
      activeBinId = activeBin.binId;

      const lbPair = dlmmPool.lbPair;
      feeRate = lbPair.parameters.baseFactor / 10000;
      estimatedApy = feeRate * 365 * 100;

      console.log(`[MeteoraLiquidity] ${key}: activeBin=${activeBinId}, feeRate=${feeRate}`);
    } catch (err) {
      console.warn(`[MeteoraLiquidity] Pool ${key} unavailable:`, err);
      available = false;
    }

    pools.push({
      key: poolKey,
      name: key,
      address: pool.address,
      tokenA: { ...pool.tokenA },
      tokenB: { ...pool.tokenB },
      estimatedApy,
      tvl,
      feeRate,
      activeBinId,
      available,
    });
  }

  return pools;
}

export async function addLiquidityToPool(
  signTransaction: (tx: Transaction) => Promise<Transaction>,
  walletAddress: string,
  poolKey: LiquidityPoolKey,
  amountA: number,
  amountB: number
): Promise<{ success: boolean; txHash?: string; error?: string }> {
  try {
    const pool = LIQUIDITY_POOLS[poolKey];
    const connection = getConnection();
    const userPubkey = new PublicKey(walletAddress);

    console.log(`[MeteoraLiquidity] Adding liquidity to ${poolKey}: ${amountA} ${pool.tokenA.displayName} + ${amountB} ${pool.tokenB.displayName}`);

    const dlmmPool = await getDlmmPool(poolKey);
    const activeBin = await dlmmPool.getActiveBin();

    const amountALamports = new BN(Math.floor(amountA * 10 ** pool.tokenA.decimals));
    const amountBLamports = new BN(Math.floor(amountB * 10 ** pool.tokenB.decimals));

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

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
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
      console.log(`[MeteoraLiquidity] Transaction confirmed: ${txHash}`);
    }

    return { success: true, txHash: lastTxHash };
  } catch (error: any) {
    console.error('[MeteoraLiquidity] Add liquidity error:', error);
    return { success: false, error: error.message || 'Falha ao depositar' };
  }
}

export async function removeLiquidityFromPool(
  signTransaction: (tx: Transaction) => Promise<Transaction>,
  walletAddress: string,
  poolKey: LiquidityPoolKey
): Promise<{ success: boolean; txHash?: string; error?: string }> {
  try {
    const connection = getConnection();
    const userPubkey = new PublicKey(walletAddress);

    console.log(`[MeteoraLiquidity] Removing liquidity from ${poolKey}`);

    const dlmmPool = await getDlmmPool(poolKey);
    const { userPositions } = await dlmmPool.getPositionsByUserAndLbPair(userPubkey);

    if (!userPositions || userPositions.length === 0) {
      return { success: false, error: 'Nenhuma posição encontrada neste par' };
    }

    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    let lastTxHash = '';

    for (const position of userPositions) {
      const binData = position.positionData.positionBinData;
      if (!binData || binData.length === 0) continue;

      const sortedBinIds = binData.map((bin: any) => bin.binId).sort((a: number, b: number) => a - b);

      const removeTxs = await dlmmPool.removeLiquidity({
        position: position.publicKey,
        user: userPubkey,
        fromBinId: sortedBinIds[0],
        toBinId: sortedBinIds[sortedBinIds.length - 1],
        bps: new BN(10000),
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
      }
    }

    return { success: true, txHash: lastTxHash };
  } catch (error: any) {
    console.error('[MeteoraLiquidity] Remove liquidity error:', error);
    return { success: false, error: error.message || 'Falha ao resgatar' };
  }
}

export async function getUserLiquidityPosition(
  walletAddress: string,
  poolKey: LiquidityPoolKey
): Promise<LiquidityPositionValue | null> {
  try {
    const pool = LIQUIDITY_POOLS[poolKey];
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
    console.warn(`[MeteoraLiquidity] Failed to get position for ${poolKey}:`, err);
    return null;
  }
}

export function getLiquidityPoolByKey(poolKey: LiquidityPoolKey) {
  return LIQUIDITY_POOLS[poolKey];
}
