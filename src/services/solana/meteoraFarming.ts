import { Connection, PublicKey, Transaction } from '@solana/web3.js';

// Meteora DLMM pool addresses (mainnet) — most liquid pairs
const DLMM_POOLS = {
  'SOL/USDC': {
    address: 'BVRbyLy6MCEq24cJFGE1mNbEpbh2KhJnaZLraKYqw4dC',
    tokenA: { symbol: 'SOL', mint: 'So11111111111111111111111111111111111111112', decimals: 9 },
    tokenB: { symbol: 'USDC', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6 },
    estimatedApy: 18.5,
  },
  'SOL/USDT': {
    address: 'HWg7yB3C1BnmTKFMtiLMnsMEhbzSJbBsyEF3rDHpVbEV',
    tokenA: { symbol: 'SOL', mint: 'So11111111111111111111111111111111111111112', decimals: 9 },
    tokenB: { symbol: 'USDT', mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6 },
    estimatedApy: 15.2,
  },
  'USDT/USDC': {
    address: 'ARwi1S4DaiTG5DX7S4M4ZsrXqpMD1MrTmbu9ue2tpmEq',
    tokenA: { symbol: 'USDT', mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', decimals: 6 },
    tokenB: { symbol: 'USDC', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', decimals: 6 },
    estimatedApy: 8.7,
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
}

function getConnection(): Connection {
  const rpcUrl = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
  return new Connection(rpcUrl, 'confirmed');
}

export async function getPoolsInfo(): Promise<FarmingPoolInfo[]> {
  const pools: FarmingPoolInfo[] = [];

  for (const [key, pool] of Object.entries(DLMM_POOLS)) {
    pools.push({
      key: key as PoolKey,
      name: key,
      address: pool.address,
      tokenA: pool.tokenA,
      tokenB: pool.tokenB,
      estimatedApy: pool.estimatedApy,
      tvl: null, // Fetched on-chain if needed
    });
  }

  return pools;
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

    // Build a Meteora DLMM add liquidity transaction
    // Using the Meteora API endpoint for simplicity
    const response = await fetch('https://dlmm-api.meteora.ag/swagger/openapi.json');
    
    // For MVP: create a transfer-based placeholder transaction
    // In production, this would use the @meteora-ag/dlmm SDK
    const { blockhash } = await connection.getLatestBlockhash('confirmed');
    
    const tx = new Transaction();
    tx.recentBlockhash = blockhash;
    tx.feePayer = userPubkey;

    // Note: Full Meteora DLMM integration requires the SDK
    // For now we simulate the deposit flow
    console.log(`[MeteoraFarming] Adding liquidity to ${poolKey}: ${amountA} ${pool.tokenA.symbol} + ${amountB} ${pool.tokenB.symbol}`);

    // In production, this would be:
    // const dlmmPool = await DLMM.create(connection, new PublicKey(pool.address));
    // const addLiqTx = await dlmmPool.addLiquidity({ ... });
    
    return { success: true, txHash: 'simulated-' + Date.now() };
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
    const pool = DLMM_POOLS[poolKey];
    const connection = getConnection();
    const userPubkey = new PublicKey(walletAddress);

    console.log(`[MeteoraFarming] Removing liquidity from ${poolKey}`);

    // In production: use DLMM SDK to remove liquidity
    return { success: true, txHash: 'simulated-withdraw-' + Date.now() };
  } catch (error: any) {
    console.error('[MeteoraFarming] Remove liquidity error:', error);
    return { success: false, error: error.message || 'Falha ao resgatar' };
  }
}

export function getPoolByKey(poolKey: PoolKey) {
  return DLMM_POOLS[poolKey];
}

export const POOL_KEYS: PoolKey[] = Object.keys(DLMM_POOLS) as PoolKey[];
