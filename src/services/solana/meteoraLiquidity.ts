import { Connection, PublicKey, Transaction, LAMPORTS_PER_SOL, Keypair } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID, getAssociatedTokenAddress } from '@solana/spl-token';
import { BN } from 'bn.js';
import DLMM, { StrategyType } from '@meteora-ag/dlmm';
import { LIQUIDITY_RANGE_BINS, type LiquidityRangeWidth } from './liquidityRules';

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
    // Pool DLMM real SOL(X)/USDT(Y) verificado on-chain.
    address: 'FPXNPrY6m3JKxiLsPxrgmq83txm7MjR6HbcmuagHDkHm',
    tokenA: { symbol: 'SOL', displayName: 'SOL', mint: TOKEN_MINTS.SOL, decimals: 9 },
    tokenB: { symbol: 'USDT', displayName: 'USDT', mint: TOKEN_MINTS.USDT, decimals: 6 },
  },
  'SOL/USDC': {
    address: 'BGm1tav58oGcsQJehL9WXBFXF7D27vZsKefj4xJKD5Y',
    tokenA: { symbol: 'SOL', displayName: 'SOL', mint: TOKEN_MINTS.SOL, decimals: 9 },
    tokenB: { symbol: 'USDC', displayName: 'USDC', mint: TOKEN_MINTS.USDC, decimals: 6 },
  },
  'USDT/USDC': {
    // On-chain pool token order is USDC (X) / USDT (Y) — DO NOT swap or balances will misalign.
    address: 'ARwi1S4DaiTG5DX7S4M4ZsrXqpMD1MrTmbu9ue2tpmEq',
    tokenA: { symbol: 'USDC', displayName: 'USDC', mint: TOKEN_MINTS.USDC, decimals: 6 },
    tokenB: { symbol: 'USDT', displayName: 'USDT', mint: TOKEN_MINTS.USDT, decimals: 6 },
  },
  'Bitcoin/USDC': {
    // Pool DLMM real WBTC(X)/USDC(Y) verificado on-chain.
    address: '3sehQcVywWcFJZ1ri3NmJ7MRkrXbViJMRNN5b6kz8Mqn',
    tokenA: { symbol: 'WBTC', displayName: 'Bitcoin', mint: TOKEN_MINTS.WBTC, decimals: 8 },
    tokenB: { symbol: 'USDC', displayName: 'USDC', mint: TOKEN_MINTS.USDC, decimals: 6 },
  },
  'Bitcoin/SOL': {
    address: '4kdxjt8pKEW4qV4ji4HANixwswDJw3Egn8L4x2BEWQqT',
    tokenA: { symbol: 'WBTC', displayName: 'Bitcoin', mint: TOKEN_MINTS.WBTC, decimals: 8 },
    tokenB: { symbol: 'SOL', displayName: 'SOL', mint: TOKEN_MINTS.SOL, decimals: 9 },
  },
  'Ethereum/USDC': {
    // Pool DLMM real WETH(X)/USDC(Y) verificado on-chain.
    address: '4tN1E9jWftNPv2eFeTbGTDRFYCPH8Sauo3q5N2AJnQXn',
    tokenA: { symbol: 'WETH', displayName: 'Ethereum', mint: TOKEN_MINTS.WETH, decimals: 8 },
    tokenB: { symbol: 'USDC', displayName: 'USDC', mint: TOKEN_MINTS.USDC, decimals: 6 },
  },
  'Ethereum/SOL': {
    address: '3potGhhaNyzvCNq1CGh2wLbZLLMjpdPtG1Hpj8q2DDVR',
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
  /** Menor APY observado nas janelas 1h/6h/24h (faixa exibida ao usuário). */
  apyLow?: number | null;
  /** Maior APY observado nas janelas 1h/6h/24h. */
  apyHigh?: number | null;
  tvl: number | null;
  feeRate: number | null;
  activeBinId: number | null;
  available: boolean;
}

export interface LiquidityPositionValue {
  totalTokenA: number;
  totalTokenB: number;
  feeA?: number;
  feeB?: number;
  /** true quando o preço saiu da faixa da posição (deixa de render taxas). */
  outOfRange?: boolean;
}


// Centralized Solana RPC (no public fallback — see src/services/solana/rpc.ts)
import { getSolanaConnection } from './rpc';

function getConnection(): Connection {
  return getSolanaConnection();
}

/**
 * Confirm a transaction with a hard timeout + polling fallback.
 * Resolves on `confirmed` OR `finalized`. Rejects on timeout (45s) or on-chain error.
 * Prevents the UI from getting stuck in "Processing..." when the RPC's WebSocket
 * subscription never fires.
 */
async function confirmWithTimeout(
  connection: Connection,
  signature: string,
  blockhash: string,
  lastValidBlockHeight: number,
  timeoutMs = 45_000,
): Promise<void> {
  const startedAt = Date.now();
  let resolved = false;

  // Strategy A: standard subscription-based confirmation
  const subPromise = connection
    .confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed')
    .then((res) => {
      if (res?.value?.err) {
        throw new Error(`Transação revertida on-chain: ${JSON.stringify(res.value.err)}`);
      }
    });

  // Strategy B: poll getSignatureStatuses every 2s
  const pollPromise = new Promise<void>((resolve, reject) => {
    const tick = async () => {
      if (resolved) return;
      try {
        const statuses = await connection.getSignatureStatuses([signature]);
        const st = statuses?.value?.[0];
        if (st?.err) {
          reject(new Error(`Transação revertida on-chain: ${JSON.stringify(st.err)}`));
          return;
        }
        if (st?.confirmationStatus === 'confirmed' || st?.confirmationStatus === 'finalized') {
          resolve();
          return;
        }
      } catch {
        // ignore transient RPC errors and keep polling
      }
      if (Date.now() - startedAt >= timeoutMs) {
        reject(new Error(`Confirmação demorou. Verifique no Solscan: ${signature}`));
        return;
      }
      setTimeout(tick, 2000);
    };
    setTimeout(tick, 2000);
  });

  // Hard timeout — even if both strategies hang
  const timeoutPromise = new Promise<void>((_, reject) =>
    setTimeout(() => reject(new Error(`Confirmação demorou. Verifique no Solscan: ${signature}`)), timeoutMs),
  );

  try {
    await Promise.race([subPromise, pollPromise, timeoutPromise]);
  } finally {
    resolved = true;
  }
}

const dlmmCache: Record<string, DLMM> = {};

async function getDlmmPool(poolKey: LiquidityPoolKey): Promise<DLMM> {
  if (dlmmCache[poolKey]) return dlmmCache[poolKey];

  const pool = LIQUIDITY_POOLS[poolKey];
  const connection = getConnection();
  // Pass Helius connection explicitly to DLMM SDK
  const dlmmPool = await DLMM.create(connection, new PublicKey(pool.address));
  dlmmCache[poolKey] = dlmmPool;
  return dlmmPool;
}

// Pre-flight balance validation helpers
// Calibrated against real Meteora DLMM on-chain costs:
//   position account rent ~0.057 + 2 ATAs ~0.004 + WSOL wrap ~0.002 + priority fee ~0.012 ≈ 0.075 SOL
const RENT_BUFFER_SOL = 0.058;
const FEE_BUFFER_SOL = 0.012;  // priority + tx fees + wrap rounding
export const LIQUIDITY_SOL_BUFFER = RENT_BUFFER_SOL + FEE_BUFFER_SOL; // ~0.07 SOL

/**
 * Fetch SPL token balance covering BOTH token programs (classic + Token-2022).
 * Returns null if RPC fails — caller MUST treat null as "unknown" (do not assume zero).
 */
export async function getSplTokenBalance(
  connection: Connection,
  ownerPubkey: PublicKey,
  mint: string,
  _decimals: number
): Promise<number | null> {
  const programs = [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID];
  let total = 0;
  let anySuccess = false;
  for (const programId of programs) {
    try {
      const accounts = await connection.getParsedTokenAccountsByOwner(ownerPubkey, { programId });
      anySuccess = true;
      for (const { account } of accounts.value) {
        const info = (account.data as any)?.parsed?.info;
        if (info?.mint !== mint) continue;
        const amount = Number(info?.tokenAmount?.uiAmount ?? 0);
        if (Number.isFinite(amount)) total += amount;
      }
    } catch (err) {
      console.warn(`[MeteoraLiquidity] SPL balance fetch failed for program ${programId.toBase58()}:`, err);
    }
  }
  if (!anySuccess) return null;

  // Double-check: if total is 0 but RPC said success, verify directly via ATA balance
  // (catches partial RPC failures where one program returned [] silently)
  if (total === 0) {
    for (const programId of programs) {
      try {
        const ata = await getAssociatedTokenAddress(new PublicKey(mint), ownerPubkey, false, programId);
        const bal = await connection.getTokenAccountBalance(ata);
        const ui = Number(bal?.value?.uiAmount ?? 0);
        if (Number.isFinite(ui) && ui > 0) {
          total = ui;
          break;
        }
      } catch {
        // ATA likely doesn't exist for this program — skip
      }
    }
  }
  return total;
}

/**
 * Parse Solana program logs to find the failing instruction & friendly PT-BR message.
 */
function parseProgramErrorLogs(error: any, tokenASymbol: string, tokenBSymbol: string): string | null {
  const logs: string[] = error?.logs || error?.transactionLogs || [];
  const fullText = (Array.isArray(logs) ? logs.join('\n') : '') + '\n' + String(error?.message || '');

  if (/insufficient funds/i.test(fullText) && /TransferChecked/i.test(fullText)) {
    const pairHasSol = tokenASymbol === 'SOL' || tokenBSymbol === 'SOL';

    // Heuristic: if `SyncNative` appears before the failing TransferChecked,
    // the failure is on the SOL/WSOL leg (Meteora wraps SOL WSOL right before the transfer).
    const idxFail = fullText.search(/Error: insufficient funds/i);
    const beforeFail = idxFail >= 0 ? fullText.slice(0, idxFail) : fullText;
    const syncNativeBefore = /Instruction: SyncNative/i.test(beforeFail);

    if (pairHasSol && syncNativeBefore) {
      return 'Após as conversões, não sobrou SOL suficiente para criar a posição e adicionar liquidez. Reduza o valor ou mantenha mais SOL livre na carteira.';
    }

    if (pairHasSol) {
      // Cannot tell with confidence which leg failed — be honest.
      return `Saldo insuficiente em uma das pernas do depósito (SOL/WSOL ou ${tokenASymbol === 'SOL' ? tokenBSymbol : tokenASymbol}). Reduza o valor e tente novamente. Os tokens convertidos continuam na sua carteira.`;
    }

    // Pair without SOL — last TransferChecked usually corresponds to token B (Meteora ordering)
    const transfers = fullText.match(/Instruction: TransferChecked/gi) || [];
    const failedToken = transfers.length >= 2 ? tokenBSymbol : tokenASymbol;
    return `Saldo insuficiente de ${failedToken} no momento da transação. Reduza o valor e tente novamente.`;
  }
  if (/InitializePosition/i.test(fullText) && /failed/i.test(fullText)) {
    return 'Falha ao criar posição na Meteora. Tente reduzir o valor depositado ou tentar novamente em alguns segundos.';
  }
  if (/AddLiquidityByStrategy/i.test(fullText) && /failed/i.test(fullText)) {
    return 'Falha ao adicionar liquidez. Verifique se os valores estão dentro do range do par e tente novamente.';
  }
  return null;
}

// Fetch real APY/TVL data from DexScreener API.
//
// APY de pool DLMM oscila MUITO. Anualizar apenas as últimas 24h produz
// números irreais (ex.: 112% a.a. num dia de volume alto). Por isso
// calculamos o APY em três janelas (1h, 6h, 24h), usamos a MEDIANA como
// número principal e min/max como faixa exibida ao usuário.
async function fetchDexScreenerData(): Promise<Record<string, { apy: number; apyLow: number; apyHigh: number; tvl: number; volume24h: number }>> {
  const result: Record<string, { apy: number; apyLow: number; apyHigh: number; tvl: number; volume24h: number }> = {};
  try {
    const addresses = Object.entries(LIQUIDITY_POOLS).map(([, p]) => p.address).join(',');
    const resp = await fetch(`https://api.dexscreener.com/latest/dex/pairs/solana/${addresses}`);
    if (!resp.ok) return result;
    const data = await resp.json();

    for (const pair of data.pairs || []) {
      const poolEntry = Object.entries(LIQUIDITY_POOLS).find(([, p]) => p.address === pair.pairAddress);
      if (!poolEntry) continue;

      const volume24h = pair.volume?.h24 || 0;
      const liquidity = pair.liquidity?.usd || 0;
      // Note: fee rate refined below with the real Meteora baseFactor when the
      // SDK is available. 0.3% is a fallback only.
      const feeRate = 0.003;

      const annualize = (dailyVolume: number) =>
        liquidity > 0 ? ((dailyVolume * feeRate) / liquidity) * 365 * 100 : 0;

      const samples = [
        annualize(volume24h),
        annualize((pair.volume?.h6 || 0) * 4),
        annualize((pair.volume?.h1 || 0) * 24),
      ].filter((v) => Number.isFinite(v) && v >= 0).sort((a, b) => a - b);

      const apy = samples.length ? samples[Math.floor(samples.length / 2)] : 0;
      const apyLow = samples.length ? samples[0] : 0;
      const apyHigh = samples.length ? samples[samples.length - 1] : 0;
      const r1 = (v: number) => Math.round(v * 10) / 10;

      result[poolEntry[0]] = {
        apy: r1(apy),
        apyLow: r1(apyLow),
        apyHigh: r1(apyHigh),
        tvl: liquidity,
        volume24h,
      };
    }
  } catch (err) {
    console.warn('[MeteoraLiquidity] DexScreener fetch failed:', err);
  }
  return result;
}

// Fallback de dados de mercado para pools que o DexScreener não indexa.
// GeckoTerminal cobre praticamente todas as pools DLMM da Meteora.
async function fetchGeckoTerminalData(
  keys: LiquidityPoolKey[],
): Promise<Record<string, { apy: number; apyLow: number; apyHigh: number; tvl: number; volume24h: number }>> {
  const result: Record<string, { apy: number; apyLow: number; apyHigh: number; tvl: number; volume24h: number }> = {};
  if (keys.length === 0) return result;
  try {
    const addresses = keys.map((k) => LIQUIDITY_POOLS[k].address).join(',');
    const resp = await fetch(`https://api.geckoterminal.com/api/v2/networks/solana/pools/multi/${addresses}`);
    if (!resp.ok) return result;
    const json = await resp.json();

    for (const item of json.data || []) {
      const attrs = item?.attributes || {};
      const address = attrs.address;
      const poolEntry = Object.entries(LIQUIDITY_POOLS).find(([, p]) => p.address === address);
      if (!poolEntry) continue;

      const tvl = Number(attrs.reserve_in_usd) || 0;
      const volume24h = Number(attrs.volume_usd?.h24) || 0;
      const feeRate = 0.003; // reescalado depois com a taxa real do par
      const annualize = (dailyVolume: number) =>
        tvl > 0 ? ((dailyVolume * feeRate) / tvl) * 365 * 100 : 0;

      const samples = [
        annualize(volume24h),
        annualize((Number(attrs.volume_usd?.h6) || 0) * 4),
        annualize((Number(attrs.volume_usd?.h1) || 0) * 24),
      ].filter((v) => Number.isFinite(v) && v >= 0).sort((a, b) => a - b);

      const r1 = (v: number) => Math.round(v * 10) / 10;
      result[poolEntry[0]] = {
        apy: r1(samples.length ? samples[Math.floor(samples.length / 2)] : 0),
        apyLow: r1(samples.length ? samples[0] : 0),
        apyHigh: r1(samples.length ? samples[samples.length - 1] : 0),
        tvl,
        volume24h,
      };
    }
  } catch (err) {
    console.warn('[MeteoraLiquidity] GeckoTerminal fetch failed:', err);
  }
  return result;
}




function toAtomicUnits(amount: number, decimals: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.floor((amount + Number.EPSILON) * 10 ** decimals);
}

// Module-scope cache for pool info (TTL 60s)
const POOLS_INFO_TTL_MS = 60_000;
let poolsInfoCache: { data: LiquidityPoolInfo[]; timestamp: number } | null = null;

export function invalidateLiquidityPoolsInfoCache() {
  poolsInfoCache = null;
}

/**
 * Static skeleton (zero RPC) — instant first paint with placeholder APY/TVL.
 */
export function getLiquidityPoolsSkeleton(): LiquidityPoolInfo[] {
  return Object.entries(LIQUIDITY_POOLS).map(([key, pool]) => {
    const poolKey = key as LiquidityPoolKey;
    return {
      key: poolKey,
      name: key,
      address: pool.address,
      tokenA: { ...pool.tokenA },
      tokenB: { ...pool.tokenB },
      estimatedApy: 0,
      tvl: null,
      feeRate: null,
      activeBinId: null,
      available: true,
    };
  });
}

// Realistic ceiling for sustainable APYs. Extrapolated values above this
// are treated as outliers (volume spike days) and rendered as "variable".
const APY_REASONABLE_CEILING = 300;
const APY_VARIABLE_SENTINEL = -1;

async function fetchLiquidityPoolSingle(
  poolKey: LiquidityPoolKey,
  dexData: { apy: number; apyLow?: number; apyHigh?: number; tvl: number; volume24h: number } | undefined
): Promise<LiquidityPoolInfo> {
  const pool = LIQUIDITY_POOLS[poolKey];
  // Mediana das janelas 1h/6h/24h (mais estável que só 24h).
  let estimatedApy = dexData?.apy && dexData.apy > 0 ? dexData.apy : 0;
  let apyLow = dexData?.apyLow ?? 0;
  let apyHigh = dexData?.apyHigh ?? 0;
  const tvl: number | null = dexData?.tvl || null;
  let feeRate: number | null = null;
  let activeBinId: number | null = null;

  try {
    const dlmmPool = await getDlmmPool(poolKey);
    const activeBin = await dlmmPool.getActiveBin();
    activeBinId = activeBin.binId;

    // Taxa real do par: o SDK devolve a taxa base em PERCENTUAL.
    // (usar `baseFactor` cru inflava o rendimento em centenas de vezes)
    try {
      const feeInfo: any = await (dlmmPool as any).getFeeInfo?.();
      const basePct = Number(feeInfo?.baseFeeRatePercentage ?? NaN);
      if (Number.isFinite(basePct) && basePct > 0 && basePct < 10) {
        feeRate = basePct / 100;
      }
    } catch (feeErr) {
      console.warn(`[MeteoraLiquidity] ${poolKey}: getFeeInfo indisponível`, feeErr);
    }
    if (!feeRate || feeRate <= 0) feeRate = 0.003; // fallback conservador

    // Reescala as amostras com a taxa real do par (o DexScreener assume 0.3%).
    const scale = feeRate / 0.003;
    if (scale > 0 && estimatedApy > 0) {
      estimatedApy = Math.round(estimatedApy * scale * 10) / 10;
      apyLow = Math.round(apyLow * scale * 10) / 10;
      apyHigh = Math.round(apyHigh * scale * 10) / 10;
    }

    // Fallback: sem amostras, anualiza as 24h.
    if (estimatedApy <= 0 && dexData && dexData.tvl > 0) {
      const dailyFees = dexData.volume24h * feeRate;
      estimatedApy = Math.round(((dailyFees / dexData.tvl) * 365 * 100) * 10) / 10;
      apyLow = estimatedApy;
      apyHigh = estimatedApy;
    }

    // Cap unrealistic values: anything above the ceiling is treated as "variable".
    if (estimatedApy > APY_REASONABLE_CEILING) {
      console.warn(`[MeteoraLiquidity] ${poolKey}: APY ${estimatedApy}% exceeds ceiling, marking as variable`);
      estimatedApy = APY_VARIABLE_SENTINEL;
    } else if (estimatedApy < 0) {
      estimatedApy = 0;
    }
    // A faixa nunca pode passar do teto exibido ao usuário.
    apyLow = Math.min(Math.max(apyLow, 0), APY_REASONABLE_CEILING);
    apyHigh = Math.min(Math.max(apyHigh, 0), APY_REASONABLE_CEILING);
    console.log(`[MeteoraLiquidity] ${poolKey}: activeBin=${activeBinId}, feeRate=${feeRate}, apy=${estimatedApy}% (faixa ${apyLow}-${apyHigh})`);
  } catch (err) {
    console.warn(`[MeteoraLiquidity] Pool ${poolKey} SDK unavailable, using market data only:`, err);
  }


  return {
    key: poolKey,
    name: poolKey,
    address: pool.address,
    tokenA: { ...pool.tokenA },
    tokenB: { ...pool.tokenB },
    estimatedApy,
    apyLow: apyLow > 0 ? apyLow : null,
    apyHigh: apyHigh > 0 ? apyHigh : null,
    tvl,
    feeRate,
    activeBinId,
    available: true,

  };
}

export async function getLiquidityPoolsInfo(): Promise<LiquidityPoolInfo[]> {
  if (poolsInfoCache && Date.now() - poolsInfoCache.timestamp < POOLS_INFO_TTL_MS) {
    return poolsInfoCache.data;
  }
  const marketData = await fetchDexScreenerData();
  const keys = Object.keys(LIQUIDITY_POOLS) as LiquidityPoolKey[];
  // Preenche com GeckoTerminal os pares que o DexScreener não indexa.
  const missing = keys.filter((k) => !marketData[k] || !marketData[k].tvl);
  if (missing.length > 0) {
    Object.assign(marketData, await fetchGeckoTerminalData(missing));
  }
  const results = await Promise.all(keys.map((k) => fetchLiquidityPoolSingle(k, marketData[k])));
  poolsInfoCache = { data: results, timestamp: Date.now() };
  return results;
}

/**
 * Fetch all pools in parallel, notifying per-pool as they resolve.
 */
export async function fetchLiquidityPoolsIncremental(
  onPool: (pool: LiquidityPoolInfo) => void
): Promise<LiquidityPoolInfo[]> {
  if (poolsInfoCache && Date.now() - poolsInfoCache.timestamp < POOLS_INFO_TTL_MS) {
    poolsInfoCache.data.forEach(onPool);
    return poolsInfoCache.data;
  }

  const marketData = await fetchDexScreenerData();
  const keys = Object.keys(LIQUIDITY_POOLS) as LiquidityPoolKey[];
  const results = await Promise.all(
    keys.map(async (k) => {
      const info = await fetchLiquidityPoolSingle(k, marketData[k]);
      onPool(info);
      return info;
    })
  );
  poolsInfoCache = { data: results, timestamp: Date.now() };
  return results;
}

export async function addLiquidityToPool(
  signTransaction: (tx: Transaction) => Promise<Transaction>,
  walletAddress: string,
  poolKey: LiquidityPoolKey,
  amountA: number,
  amountB: number,
  onSignatureSent?: (txHash: string) => void,
  rangeWidth: LiquidityRangeWidth = 'padrao',
): Promise<{ success: boolean; txHash?: string; error?: string }> {
  try {
    const pool = LIQUIDITY_POOLS[poolKey];
    const connection = getConnection();
    const userPubkey = new PublicKey(walletAddress);

    console.log(`[MeteoraLiquidity] Adding liquidity to ${poolKey}: ${amountA} ${pool.tokenA.displayName} + ${amountB} ${pool.tokenB.displayName}`);

    // Pre-flight balance validation
    const isASol = pool.tokenA.mint === TOKEN_MINTS.SOL;
    const isBSol = pool.tokenB.mint === TOKEN_MINTS.SOL;

    const lamports = await connection.getBalance(userPubkey);
    const userSol = lamports / LAMPORTS_PER_SOL;

    const solNeededForDeposit = (isASol ? amountA : 0) + (isBSol ? amountB : 0);
    const requiredSol = solNeededForDeposit + LIQUIDITY_SOL_BUFFER;

    if (userSol < requiredSol) {
      const maxDepositable = Math.max(0, userSol - LIQUIDITY_SOL_BUFFER);
      const depositPart = solNeededForDeposit > 0
        ? `${solNeededForDeposit.toFixed(4)} SOL do depósito + ${LIQUIDITY_SOL_BUFFER.toFixed(2)} SOL reservados para taxa de rede e aluguel da posição`
        : `${LIQUIDITY_SOL_BUFFER.toFixed(2)} SOL reservados para taxa de rede e aluguel da posição`;
      const suggestion = solNeededForDeposit > 0 && maxDepositable > 0
        ? ` Reduza o valor para no máximo ${maxDepositable.toFixed(4)} SOL ou adicione mais SOL na carteira.`
        : ' Adicione mais SOL na carteira.';
      return {
        success: false,
        error: `Você tem ${userSol.toFixed(4)} SOL. Precisa de ${requiredSol.toFixed(4)} SOL no total (${depositPart}).${suggestion}`,
      };
    }

    // Validate non-SOL token balances using token atomic units to avoid false positives from float math
    if (!isASol) {
      const balA = await getSplTokenBalance(connection, userPubkey, pool.tokenA.mint, pool.tokenA.decimals);
      if (balA === null) {
        return { success: false, error: `Não foi possível verificar seu saldo de ${pool.tokenA.displayName}. Tente novamente em alguns segundos.` };
      }
      const availableAUnits = toAtomicUnits(balA, pool.tokenA.decimals);
      const requestedAUnits = toAtomicUnits(amountA, pool.tokenA.decimals);
      if (availableAUnits < requestedAUnits) {
        return {
          success: false,
          error: `Saldo insuficiente de ${pool.tokenA.displayName}. Você tem ${balA.toFixed(4)} e precisa de ${amountA.toFixed(4)}.`,
        };
      }
    }
    if (!isBSol) {
      const balB = await getSplTokenBalance(connection, userPubkey, pool.tokenB.mint, pool.tokenB.decimals);
      if (balB === null) {
        return { success: false, error: `Não foi possível verificar seu saldo de ${pool.tokenB.displayName}. Tente novamente em alguns segundos.` };
      }
      const availableBUnits = toAtomicUnits(balB, pool.tokenB.decimals);
      const requestedBUnits = toAtomicUnits(amountB, pool.tokenB.decimals);
      if (availableBUnits < requestedBUnits) {
        return {
          success: false,
          error: `Saldo insuficiente de ${pool.tokenB.displayName}. Você tem ${balB.toFixed(4)} e precisa de ${amountB.toFixed(4)}.`,
        };
      }
    }

    const dlmmPool = await getDlmmPool(poolKey);

    // Guard-rail: garante que os mints configurados batem com a pool on-chain.
    // Se não baterem, abortamos ANTES de qualquer conversão — evita gastar taxa
    // e cair em "insufficient funds" no meio da operação.
    const onchainX = dlmmPool.lbPair.tokenXMint.toBase58();
    const onchainY = dlmmPool.lbPair.tokenYMint.toBase58();
    if (onchainX !== pool.tokenA.mint || onchainY !== pool.tokenB.mint) {
      console.error(`[MeteoraLiquidity] Mint mismatch em ${poolKey}: onchain ${onchainX}/${onchainY} vs config ${pool.tokenA.mint}/${pool.tokenB.mint}`);
      return {
        success: false,
        error: `O par ${pool.tokenA.displayName}/${pool.tokenB.displayName} está temporariamente indisponível para depósito. Escolha outro par.`,
      };
    }

    const activeBin = await dlmmPool.getActiveBin();

    const amountALamports = new BN(Math.floor(amountA * 10 ** pool.tokenA.decimals));
    const amountBLamports = new BN(Math.floor(amountB * 10 ** pool.tokenB.decimals));

    const TOTAL_RANGE_INTERVAL = LIQUIDITY_RANGE_BINS[rangeWidth] ?? LIQUIDITY_RANGE_BINS.padrao;
    const minBinId = activeBin.binId - TOTAL_RANGE_INTERVAL;
    const maxBinId = activeBin.binId + TOTAL_RANGE_INTERVAL;
    console.log(`[MeteoraLiquidity] Faixa ${rangeWidth}: ±${TOTAL_RANGE_INTERVAL} bins (${minBinId}..${maxBinId})`);

    // Generate a real Keypair for the position. The position account must be a co-signer
    // (System Program creates it). Using PublicKey.unique() leaves the slot zeroed
    // serialize fails later with "Missing signature for 1111...112".
    const positionKeypair = Keypair.generate();

    const createPositionTx = await dlmmPool.initializePositionAndAddLiquidityByStrategy({
      positionPubKey: positionKeypair.publicKey,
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

    // Pre-flight simulation on FIRST tx (catch insufficient funds before signing)
    try {
      const firstTx = transactions[0];
      firstTx.recentBlockhash = blockhash;
      firstTx.feePayer = userPubkey;
      const sim = await connection.simulateTransaction(firstTx);
      if (sim.value.err) {
        const friendly = parseProgramErrorLogs(
          { logs: sim.value.logs, message: JSON.stringify(sim.value.err) },
          pool.tokenA.displayName,
          pool.tokenB.displayName
        );
        if (friendly) {
          console.warn('[MeteoraLiquidity] Pre-flight blocked:', friendly);
          return { success: false, error: friendly };
        }
        console.warn('[MeteoraLiquidity] Pre-flight returned err but no friendly mapping; proceeding:', sim.value.err);
      }
    } catch (simErr) {
      console.warn('[MeteoraLiquidity] Pre-flight simulation threw (non-fatal, proceeding):', simErr);
    }

    let lastTxHash = '';
    for (const tx of transactions) {
      tx.recentBlockhash = blockhash;
      tx.feePayer = userPubkey;

      // Try to co-sign with positionKeypair on EVERY tx. partialSign throws if the key
      // is not actually a required signer for this message — that's expected and safe to ignore.
      // We can't rely on tx.signatures inspection here because the array is only fully populated
      // after compileMessage() runs (during partialSign/serialize itself).
      let positionSignedHere = false;
      try {
        tx.partialSign(positionKeypair);
        positionSignedHere = true;
      } catch (e) {
        // positionKeypair is not a signer for this tx (e.g. pre-instructions tx) — fine.
      }

      // Defensive log: which signers have non-zero signatures BEFORE wallet sign
      const sigsBefore = tx.signatures.map(s => ({
        pk: s.publicKey.toBase58().slice(0, 8),
        signed: !!s.signature && !s.signature.every(b => b === 0),
      }));
      console.log('[MeteoraLiquidity] signatures BEFORE wallet sign:', sigsBefore, 'positionSignedHere:', positionSignedHere);

      const signedTx = await signTransaction(tx);

      // Defensive log: signers AFTER wallet sign
      const sigsAfter = signedTx.signatures.map(s => ({
        pk: s.publicKey.toBase58().slice(0, 8),
        signed: !!s.signature && !s.signature.every(b => b === 0),
      }));
      console.log('[MeteoraLiquidity] signatures AFTER wallet sign:', sigsAfter);

      // Re-apply positionKeypair locally if Privy dropped it during the round-trip.
      if (positionSignedHere) {
        const posSig = signedTx.signatures.find(s => s.publicKey.equals(positionKeypair.publicKey));
        const isMissing = !posSig?.signature || posSig.signature.every(b => b === 0);
        if (isMissing) {
          console.log('[MeteoraLiquidity] Re-signing locally with positionKeypair (Privy dropped it)');
          signedTx.partialSign(positionKeypair);
        }
      }

      const rawTx = signedTx.serialize();
      const txHash = await connection.sendRawTransaction(rawTx, {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
      });
      try { onSignatureSent?.(txHash); } catch (e) { console.warn('[MeteoraLiquidity] add onSignatureSent cb error:', e); }

      // Hard 30s ceiling — never let the UI hang on confirmation. The tx is already
      // in mempool; if the RPC subscription is slow, return success and let the UI
      // refresh pick up the on-chain state in the background. Mirrors removeLiquidity.
      try {
        await Promise.race([
          confirmWithTimeout(connection, txHash, blockhash, lastValidBlockHeight),
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('confirmation-ceiling-30s')), 30_000),
          ),
        ]);
      } catch (confirmErr: any) {
        if (confirmErr?.message === 'confirmation-ceiling-30s') {
          console.warn('[MeteoraLiquidity] addLiquidity confirmation 30s ceiling hit — assuming success', txHash);
        } else {
          throw confirmErr;
        }
      }

      lastTxHash = txHash;
      console.log(`[MeteoraLiquidity] Transaction confirmed: ${txHash}`);
    }

    return { success: true, txHash: lastTxHash };
  } catch (error: any) {
    console.error('[MeteoraLiquidity] Add liquidity error:', error);
    const msg = error?.message || 'Falha ao depositar';

    // Try parser first for instruction-level errors
    const poolForErr = LIQUIDITY_POOLS[poolKey];
    const friendly = parseProgramErrorLogs(error, poolForErr.tokenA.displayName, poolForErr.tokenB.displayName);
    if (friendly) return { success: false, error: friendly };

    if (msg.includes('insufficient funds') || msg.includes('0x1')) {
      return {
        success: false,
        error: 'Saldo insuficiente para concluir a operação. Verifique o saldo de SOL (taxas + aluguel ~0.07 SOL) e dos tokens depositados.',
      };
    }
    return { success: false, error: msg };
  }
}

export async function removeLiquidityFromPool(
  signTransaction: (tx: Transaction) => Promise<Transaction>,
  walletAddress: string,
  poolKey: LiquidityPoolKey,
  onSignatureSent?: (txHash: string) => void,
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
        try { onSignatureSent?.(txHash); } catch (e) { console.warn('[MeteoraLiquidity] remove onSignatureSent cb error:', e); }

        // Hard 30s ceiling — never let the UI hang on confirmation. The tx is already
        // in mempool; if confirmation is slow, return success and let the UI refresh
        // pick up the on-chain state in the background.
        try {
          await Promise.race([
            confirmWithTimeout(connection, txHash, blockhash, lastValidBlockHeight),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error('confirmation-ceiling-30s')), 30_000),
            ),
          ]);
        } catch (confirmErr: any) {
          if (confirmErr?.message === 'confirmation-ceiling-30s') {
            console.warn('[MeteoraLiquidity] confirmation 30s ceiling hit — assuming success', txHash);
          } else {
            throw confirmErr;
          }
        }

        lastTxHash = txHash;
      }
    }

    return { success: true, txHash: lastTxHash };
  } catch (error: any) {
    console.error('[MeteoraLiquidity] Remove liquidity error:', error);
    return { success: false, error: error.message || 'Falha ao resgatar' };
  }
}

/**
 * Uma posição DLMM só cobra taxa quando o bin ativo (preço atual) está dentro
 * da faixa de bins da posição. Fora dela o dinheiro continua na pool, seguro,
 * mas para de render.
 */
// deno-lint-ignore no-explicit-any
function isPositionOutOfRange(positionData: any, activeId: number | null): boolean {
  if (activeId == null || !Number.isFinite(activeId)) return false;
  const lower = Number(positionData?.lowerBinId);
  const upper = Number(positionData?.upperBinId);
  if (!Number.isFinite(lower) || !Number.isFinite(upper)) return false;
  return activeId < lower || activeId > upper;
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
    let feeA = 0;
    let feeB = 0;
    let outOfRange = false;

    const activeId: number | null = (() => {
      try { return Number((dlmmPool as any).lbPair?.activeId); } catch { return null; }
    })();

    for (const position of userPositions) {
      const pd: any = position.positionData ?? {};
      const aggX = pd.totalXAmount;
      const aggY = pd.totalYAmount;
      if (aggX != null || aggY != null) {
        totalTokenA += Number(aggX ?? 0) / 10 ** pool.tokenA.decimals;
        totalTokenB += Number(aggY ?? 0) / 10 ** pool.tokenB.decimals;
      } else {
        for (const binData of pd.positionBinData ?? []) {
          totalTokenA += Number(binData.positionXAmount) / 10 ** pool.tokenA.decimals;
          totalTokenB += Number(binData.positionYAmount) / 10 ** pool.tokenB.decimals;
        }
      }
      const fX = pd.feeX;
      const fY = pd.feeY;
      if (fX) feeA += Number(fX) / 10 ** pool.tokenA.decimals;
      if (fY) feeB += Number(fY) / 10 ** pool.tokenB.decimals;
      if (isPositionOutOfRange(pd, activeId)) outOfRange = true;
    }

    console.log(`[MeteoraLiquidity] getUserLiquidityPosition ${poolKey}`, { totalTokenA, totalTokenB, feeA, feeB, outOfRange });
    return { totalTokenA, totalTokenB, feeA, feeB, outOfRange };

  } catch (err) {
    console.warn(`[MeteoraLiquidity] Failed to get position for ${poolKey}:`, err);
    return null;
  }
}

export function getLiquidityPoolByKey(poolKey: LiquidityPoolKey) {
  return LIQUIDITY_POOLS[poolKey];
}

export interface OnchainLiquidityDiscovery {
  poolKey: LiquidityPoolKey;
  poolAddress: string;
  totalTokenA: number;
  totalTokenB: number;
  feeA: number;
  feeB: number;
  outOfRange?: boolean;
}

// Reverse lookup: lbPair address (lowercased) poolKey
const POOL_ADDRESS_TO_KEY: Record<string, LiquidityPoolKey> = Object.entries(LIQUIDITY_POOLS).reduce(
  (acc, [key, pool]) => {
    acc[pool.address.toLowerCase()] = key as LiquidityPoolKey;
    return acc;
  },
  {} as Record<string, LiquidityPoolKey>,
);

/**
 * Discover ALL Meteora DLMM liquidity positions held by a wallet across the 7 known pools.
 * Pure on-chain via the SDK — no CORS-blocked REST endpoints.
 */
export async function getAllUserLiquidityPositionsOnchain(
  walletAddress: string,
): Promise<OnchainLiquidityDiscovery[]> {
  try {
    const connection = getConnection();
    const userPubkey = new PublicKey(walletAddress);
    const map = await DLMM.getAllLbPairPositionsByUser(connection, userPubkey);
    console.log('[MeteoraLiquidity] SDK returned', map.size, 'lbPair entries for', walletAddress);

    const out: OnchainLiquidityDiscovery[] = [];
    for (const [lbPairAddress, info] of map.entries()) {
      const poolKey = POOL_ADDRESS_TO_KEY[lbPairAddress.toLowerCase()];
      console.log('[MeteoraLiquidity] entry', lbPairAddress, '→ poolKey:', poolKey, 'positions:', info?.lbPairPositionsData?.length ?? 0);
      if (!poolKey) continue;
      const pool = LIQUIDITY_POOLS[poolKey];

      let totalTokenA = 0;
      let totalTokenB = 0;
      let feeA = 0;
      let feeB = 0;
      let outOfRange = false;
      const activeId: number | null = (() => {
        try { return Number((info as any).lbPair?.activeId); } catch { return null; }
      })();
      for (const lbPos of info.lbPairPositionsData) {
        const pd: any = lbPos.positionData ?? {};
        // Prefer the aggregated totals (always present); fall back to per-bin if missing.
        const aggX = pd.totalXAmount;
        const aggY = pd.totalYAmount;
        if (aggX != null || aggY != null) {
          totalTokenA += Number(aggX ?? 0) / 10 ** pool.tokenA.decimals;
          totalTokenB += Number(aggY ?? 0) / 10 ** pool.tokenB.decimals;
        } else {
          for (const bin of pd.positionBinData ?? []) {
            totalTokenA += Number(bin.positionXAmount) / 10 ** pool.tokenA.decimals;
            totalTokenB += Number(bin.positionYAmount) / 10 ** pool.tokenB.decimals;
          }
        }
        const fX = pd.feeX;
        const fY = pd.feeY;
        if (fX) feeA += Number(fX) / 10 ** pool.tokenA.decimals;
        if (fY) feeB += Number(fY) / 10 ** pool.tokenB.decimals;
        if (isPositionOutOfRange(pd, activeId)) outOfRange = true;
      }

      console.log('[MeteoraLiquidity] aggregated', poolKey, { totalTokenA, totalTokenB, feeA, feeB, outOfRange });

      if (totalTokenA > 1e-9 || totalTokenB > 1e-9 || feeA > 1e-9 || feeB > 1e-9) {
        out.push({
          poolKey,
          poolAddress: pool.address,
          totalTokenA,
          totalTokenB,
          feeA,
          feeB,
          outOfRange,
        });
      }
    }
    return out;
  } catch (err) {
    // Propaga o erro: o chamador precisa distinguir "não tem posição" de
    // "não consegui ler a blockchain". Engolir o erro fazia posições resgatadas
    // continuarem aparecendo (estado antigo preservado como se fosse válido).
    console.warn('[MeteoraLiquidity] getAllUserLiquidityPositionsOnchain failed:', err);
    throw err;
  }
}

