/**
 * Jupiter API Integration Service (v2 — rewritten)
 * All API calls proxied through Supabase Edge Function.
 * Uses direct fetch instead of supabase.functions.invoke for reliable error handling.
 */

import { Connection, VersionedTransaction } from '@solana/web3.js';
import { getSolanaConnection } from './rpc';
import { XSTOCKS, isSwapV2Mint, isSwapV2OnlyMint, isUsdcOnlyStockMint } from '@/config/xstocks';
import { executeSwapV2, getSwapV2Quote, SwapV2Error, type SwapV2Context } from './jupiterSwapV2';
import { SWAP_TOKEN_CATALOG, LEGACY_SWAP_TOKENS } from '@/config/swapTokenCatalog';
import { quoteRequestGate, JUPITER_BUSY_MESSAGE } from './jupiterQuoteRequests';
import {
  baseUnitsToScaledUiAmount,
  readScaledUiMultipliers,
  scaledUiAmountToBaseUnits,
} from './scaledUiAmount';
import { isBestOfSwapEnabled } from './swapAggregatorMode';
import { SWAP_FEE_RATE } from './whaileFeeService';
import {
  buildTitanSwapTransaction,
  fetchTitanExecutableQuote,
  titanInAmountRaw,
  titanOutAmountRaw,
  titanRouteLabels,
  type TitanExecutableQuote,
} from './titanSwap';

const SUPABASE_URL = 'https://ugbpfywxmeiiouwjoowz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc';

export interface JupiterTokenInfo {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
}

export interface JupiterQuoteResponse {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  slippageBps: number;
  priceImpactPct: string;
  routePlan: Array<{
    swapInfo: {
      ammKey: string;
      label: string;
      inputMint: string;
      outputMint: string;
      inAmount: string;
      outAmount: string;
      feeAmount?: string;
      feeMint?: string;
    };
    percent: number;
  }>;
  contextSlot?: number;
  timeTaken?: number;
}

export interface JupiterSwapResult {
  success: boolean;
  txSignature?: string;
  error?: string;
}

export type SwapQuoteSource = 'jupiter' | 'titan' | 'jupiter-v2';

export interface QuoteResult {
  inputAmount: number;
  outputAmount: number;
  inputSymbol: string;
  outputSymbol: string;
  /**
   * Jupiter-reported impact as a fraction (0.01 = 1%).
   * `null` when the route does not report impact (Titan-only) — callers must
   * use market value loss via assessPriceImpact, never treat missing as 0%.
   */
  priceImpact: number | null;
  fee: number;
  feeUsd: number;
  minimumReceived: number;
  route: string[];
  /** Jupiter wire quote when source is jupiter (also kept as Jupiter fallback snapshot). */
  rawQuote: JupiterQuoteResponse | null;
  source?: SwapQuoteSource;
  /** Present when Titan won the best-of comparison. */
  titanExecutable?: TitanExecutableQuote;
  /** Jupiter Swap V2 order (new stocks and ETFs only); executed through /execute, never /swap/v1. */
  swapV2?: SwapV2Context;
  /** Jupiter fee on the V2 route, in basis points. */
  jupiterFeeBps?: number;
}

const isSwapV2Wire = (quote: unknown): boolean => !!quote && typeof quote === 'object' && (quote as any).swapV2 === true;

/** Net output after Whaile fee rate (fee is currently 0 — still applied so ranking stays correct when re-enabled). */
function netOutAfterWhaileFee(outAmount: number): number {
  return outAmount * (1 - SWAP_FEE_RATE);
}

function isQuoteResult(value: unknown): value is QuoteResult {
  return !!value && typeof value === 'object' && 'outputAmount' in (value as object) && 'inputSymbol' in (value as object);
}

// Well-known Solana token mint addresses
const TOKEN_MINTS: Record<string, string> = {
  'SOL': 'So11111111111111111111111111111111111111112',
  'USDC': 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  'USDT': 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
  'WBTC': '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh',
  'BTC': '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh',
  'WETH': '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs',
  'ETH': '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs',
  'BONK': 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  'JUP': 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
  'RAY': '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
  'PYTH': 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',
  'RNDR': 'rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof',
  'USDY': 'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6',
  'jitoSOL': 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
  'JITOSOL': 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
  'bSOL': 'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1',
  'BSOL': 'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1',
  'syrupUSDC': 'AvZZF1YaZDziPY2RCK4oJrRVrbN3mTD9NL24hPeaZeUj',
  'SYRUPUSDC': 'AvZZF1YaZDziPY2RCK4oJrRVrbN3mTD9NL24hPeaZeUj',
  'PAXG': '5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW',
  'paxg': '5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW',
};

// Backed Finance xStocks — sempre derivados de src/config/xstocks.ts
for (const token of [...SWAP_TOKEN_CATALOG, ...LEGACY_SWAP_TOKENS]) {
  TOKEN_MINTS[token.symbol.toUpperCase()] = token.address;
}
TOKEN_MINTS.WXRP = TOKEN_MINTS.XRP;
TOKEN_MINTS.NEAR = TOKEN_MINTS.WNEAR;

// (fonte única da verdade; evita mints divergentes/não negociáveis).
for (const s of XSTOCKS) {
  TOKEN_MINTS[s.symbol.toUpperCase()] = s.mint;
  TOKEN_MINTS[s.ticker.toUpperCase()] = s.mint;
}

/**
 * Registra symbol → mint para tokens resolvidos dinamicamente (cache Jupiter,
 * Helius DAS, seletor de swap). Não sobrescreve um símbolo já mapeado para
 * outro mint — o primeiro registro (geralmente o verificado) vence.
 */
export function registerTokenMint(symbol: string, mint: string): void {
  const key = symbol.toUpperCase();
  if (!key || !mint) return;
  if (!TOKEN_MINTS[key]) {
    TOKEN_MINTS[key] = mint;
  }
}

/**
 * Call jupiter-proxy edge function using direct fetch (not supabase SDK).
 * This gives us full control over error extraction.
 */
async function callJupiterProxy(endpoint: string, params: Record<string, any>, timeoutMs = 10000, priority = false): Promise<any> {
  if (priority) return quoteRequestGate.runPriority(() => fetchJupiterProxy(endpoint, params, timeoutMs));
  if (endpoint === 'quote' || endpoint === 'price') {
    const key = JSON.stringify([endpoint, Object.entries(params).sort(([a], [b]) => a.localeCompare(b))]);
    return quoteRequestGate.run(key, () => fetchJupiterProxy(endpoint, params, timeoutMs));
  }
  return fetchJupiterProxy(endpoint, params, timeoutMs);
}

async function fetchJupiterProxy(endpoint: string, params: Record<string, any>, timeoutMs: number): Promise<any> {
  console.log(`🪐 [Jupiter][Proxy] Calling: ${endpoint}`, params);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/jupiter-proxy`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ endpoint, params }),
      signal: controller.signal,
    });

    if (response.status === 429) {
      const retry = Number(response.headers.get('Retry-After'));
      quoteRequestGate.pauseReadAfterThrottle(Number.isFinite(retry) && retry > 0 ? retry : undefined);
      throw new Error(JUPITER_BUSY_MESSAGE);
    }
    const data = await response.json();

    if (data?.jupiterStatus === 429 || data?.rateLimited) {
      quoteRequestGate.pauseReadAfterThrottle(Number(data.retryAfterSeconds) || undefined);
      throw new Error(JUPITER_BUSY_MESSAGE);
    }

    if (!response.ok) {
      const errorMsg = data?.error || data?.message || `Proxy retornou status ${response.status}`;
      console.error(`❌ [Jupiter][Proxy] Error ${response.status}:`, errorMsg);
      throw new Error(errorMsg);
    }

    if (data?.error) {
      throw new Error(typeof data.error === 'string' ? data.error : JSON.stringify(data.error));
    }

    return data;
  } catch (err: any) {
    if (err.name === 'AbortError') {
      throw new Error('Cotação demorou demais. Tente novamente.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

class JupiterService {
  private tokenList: JupiterTokenInfo[] = [];
  private tokenListLoaded = false;
  private scaleCache = new Map<string, { multiplier: number; expiresAt: number }>();

  getConnection(): Connection {
    // Sempre a connection autenticada do proxy — Connection sem headers toma 401.
    return getSolanaConnection();
  }

  private async getScaledUiMultipliers(mints: string[]): Promise<Map<string, number>> {
    const now = Date.now();
    const unique = [...new Set(mints)];
    const missing = unique.filter((mint) => (this.scaleCache.get(mint)?.expiresAt ?? 0) <= now);
    if (missing.length > 0) {
      try {
        const observed = await readScaledUiMultipliers(this.getConnection(), missing);
        for (const mint of missing) {
          const multiplier = observed.get(mint) ?? 1;
          this.scaleCache.set(mint, { multiplier, expiresAt: now + 30_000 });
        }
      } catch (err) {
        // Não derruba a cotação Jupiter se a leitura de escala falhar.
        console.warn('[Jupiter] Scaled UI read failed; using 1x multipliers', err);
        for (const mint of missing) {
          this.scaleCache.set(mint, { multiplier: 1, expiresAt: now + 5_000 });
        }
      }
    }
    return new Map(unique.map((mint) => [mint, this.scaleCache.get(mint)?.multiplier ?? 1] as const));
  }

  getTokenMint(symbol: string): string | null {
    return TOKEN_MINTS[symbol.toUpperCase()] || null;
  }

  async loadTokenList(): Promise<JupiterTokenInfo[]> {
    if (this.tokenListLoaded && this.tokenList.length > 0) {
      return this.tokenList;
    }

    const fallback = this.getFallbackTokens();
    this.tokenList = fallback;
    this.tokenListLoaded = true;

    // Enrich in background (best-effort)
    this.enrichTokenListFromProxy().catch((err) => {
      console.warn(`[Jupiter][TokenList] Background enrichment failed: ${err.message}`);
    });

    return this.tokenList;
  }

  private async enrichTokenListFromProxy(): Promise<void> {
    try {
      const data = await callJupiterProxy('tokens', { query: 'verified' }, 15000);

      if (Array.isArray(data) && data.length > 0 && (data[0]?.address || data[0]?.id)) {
        const mapped: JupiterTokenInfo[] = data
          .filter((t: any) => t.isVerified !== false)
          .map((t: any) => ({
            address: t.address || t.id || t.mint,
            symbol: t.symbol,
            name: t.name || t.symbol,
            decimals: t.decimals ?? 6,
            logoURI: t.logoURI || t.logo_uri || t.icon || undefined,
          }));

        const existingAddresses = new Set(this.tokenList.map(t => t.address));
        for (const token of mapped) {
          if (!existingAddresses.has(token.address)) {
            this.tokenList.push(token);
            existingAddresses.add(token.address);
          }
          if (!TOKEN_MINTS[token.symbol.toUpperCase()]) {
            TOKEN_MINTS[token.symbol.toUpperCase()] = token.address;
          }
        }
        console.log(`✅ [Jupiter][TokenList] Enriched to ${this.tokenList.length} tokens`);
      }
    } catch (err: any) {
      console.warn(`[Jupiter][TokenList] Enrichment error: ${err.message}`);
    }
  }

  private getFallbackTokens(): JupiterTokenInfo[] {
    return [
      ...SWAP_TOKEN_CATALOG,
      { address: 'So11111111111111111111111111111111111111112', symbol: 'SOL', name: 'Solana', decimals: 9, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png' },
      { address: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', symbol: 'USDT', name: 'Tether USD', decimals: 6, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB/logo.svg' },
      { address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC', name: 'USD Coin', decimals: 6, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png' },
      { address: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh', symbol: 'WBTC', name: 'Bitcoin', decimals: 8, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh/logo.png' },
      { address: '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs', symbol: 'WETH', name: 'Ethereum', decimals: 8, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs/logo.png' },
      { address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk', decimals: 5, logoURI: 'https://arweave.net/hQiPZOsRZXGXBJd_82PhVdlM_hACsT_q6wqwf5cSY7I' },
      { address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP', name: 'Jupiter', decimals: 6, logoURI: 'https://static.jup.ag/jup/icon.png' },
      { address: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R', symbol: 'RAY', name: 'Raydium', decimals: 6, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R/logo.png' },
      { address: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3', symbol: 'PYTH', name: 'Pyth Network', decimals: 6, logoURI: 'https://pyth.network/token.png' },
    ];
  }

  findTokenBySymbol(symbol: string): JupiterTokenInfo | null {
    const upperSymbol = symbol.toUpperCase();
    
    const knownMint = TOKEN_MINTS[upperSymbol];
    if (knownMint) {
      const curated = SWAP_TOKEN_CATALOG.find(t => t.address === knownMint)
        || LEGACY_SWAP_TOKENS.find(t => t.address === knownMint);
      if (curated) return curated;
      const fromList = this.tokenList.find(t => t.address === knownMint);
      if (fromList) return fromList;
      
      const KNOWN_DECIMALS: Record<string, number> = {
        SOL: 9, USDC: 6, USDT: 6, WBTC: 8, BTC: 8, WETH: 8, ETH: 8,
        BONK: 5, JUP: 6, RAY: 6, PYTH: 6, RNDR: 8, SYRUPUSDC: 6, USDY: 6, PAXG: 6,
        // Backed Finance xStocks
        AAPLX: 8, TSLAX: 8, NVDAX: 8, MSFTX: 8, GOOGLX: 8,
        METAX: 8, AMZNX: 8, COINX: 8, MSTRX: 8, SPYX: 8,
      };

      return {
        address: knownMint,
        symbol: upperSymbol,
        name: upperSymbol,
        decimals:
          KNOWN_DECIMALS[upperSymbol] ??
          XSTOCKS.find(
            (s) =>
              s.symbol.toUpperCase() === upperSymbol ||
              s.ticker.toUpperCase() === upperSymbol,
          )?.decimals ??
          6,
      };
    }

    return this.tokenList.find(
      t => t.symbol.toUpperCase() === upperSymbol
    ) || null;
  }

  /**
   * Get swap quote from Jupiter API via proxy.
   * When best_of is enabled and userPublicKey is set, races Titan and keeps the higher net out.
   */
  async getQuote(
    inputSymbol: string,
    outputSymbol: string,
    amountIn: number,
    slippageBps: number = 50,
    extra?: {
      excludeDexes?: string;
      restrictIntermediateTokens?: boolean;
      onlyDirectRoutes?: boolean;
      maxAccounts?: number;
      priority?: boolean;
      userPublicKey?: string;
      /** Force Jupiter-only for this call (rollback / internal requote). */
      jupiterOnly?: boolean;
    }
  ): Promise<QuoteResult | null> {
    const inputToken = this.findTokenBySymbol(inputSymbol);
    const outputToken = this.findTokenBySymbol(outputSymbol);

    if (!inputToken || !outputToken) {
      throw new Error(`Token não encontrado: ${!inputToken ? inputSymbol : outputSymbol}`);
    }

    const multipliers = await this.getScaledUiMultipliers([inputToken.address, outputToken.address]);
    const inputMultiplier = multipliers.get(inputToken.address) ?? 1;
    const outputMultiplier = multipliers.get(outputToken.address) ?? 1;
    const amountInSmallestUnit = scaledUiAmountToBaseUnits(amountIn, inputToken.decimals, inputMultiplier);

    if (amountInSmallestUnit <= 0) return null;

    // Ações e ETFs: rota Swap V2 (order + execute). Criptos e o resto seguem no v1 abaixo;
    // cestas pedem cotação v1 (jupiterOnly) e continuam nele para as ações que têm esse caminho.
    const stockPair = isSwapV2Mint(inputToken.address) || isSwapV2Mint(outputToken.address);
    const v2Only = isSwapV2OnlyMint(inputToken.address) || isSwapV2OnlyMint(outputToken.address);
    // Ações e ETFs da Ondo só negociam com USDC; não pede cotação que a Jupiter recusa.
    const usdcMint = TOKEN_MINTS['USDC'];
    if (
      (isUsdcOnlyStockMint(outputToken.address) && inputToken.address !== usdcMint) ||
      (isUsdcOnlyStockMint(inputToken.address) && outputToken.address !== usdcMint)
    ) {
      throw new SwapV2Error('SWAP_V2_USDC_ONLY');
    }
    if (stockPair && (v2Only || !extra?.jupiterOnly)) {
      return getSwapV2Quote({
        callProxy: callJupiterProxy,
        inputSymbol,
        outputSymbol,
        inputMint: inputToken.address,
        outputMint: outputToken.address,
        inputDecimals: inputToken.decimals,
        outputDecimals: outputToken.decimals,
        inputMultiplier,
        outputMultiplier,
        amountIn,
        amountRaw: amountInSmallestUnit.toString(),
        taker: extra?.userPublicKey,
        priority: extra?.priority === true,
      });
    }

    console.log(`🪐 [Jupiter] Getting quote: ${amountIn} ${inputSymbol} → ${outputSymbol}`, extra || {});

    const quoteParams: Record<string, string> = {
      inputMint: inputToken.address,
      outputMint: outputToken.address,
      amount: amountInSmallestUnit.toString(),
      slippageBps: slippageBps.toString(),
      swapMode: 'ExactIn',
    };
    if (extra?.excludeDexes) quoteParams.excludeDexes = extra.excludeDexes;
    if (extra?.restrictIntermediateTokens) quoteParams.restrictIntermediateTokens = 'true';
    if (extra?.onlyDirectRoutes) quoteParams.onlyDirectRoutes = 'true';
    if (extra?.maxAccounts) quoteParams.maxAccounts = String(extra.maxAccounts);

    const jupiterPromise = callJupiterProxy('quote', quoteParams, 8000, extra?.priority === true).then(
      (quote: JupiterQuoteResponse) => {
        const outputAmount = baseUnitsToScaledUiAmount(quote.outAmount, outputToken.decimals, outputMultiplier);
        const minimumReceived = baseUnitsToScaledUiAmount(
          quote.otherAmountThreshold,
          outputToken.decimals,
          outputMultiplier,
        );

        const SOL_MINT = 'So11111111111111111111111111111111111111112';
        const SOL_DECIMALS = 9;
        let totalFeeSolSmallestUnit = 0;
        const routeLabels: string[] = [];

        for (const step of quote.routePlan || []) {
          const feeAmount = parseInt(step.swapInfo.feeAmount || '0');
          if (step.swapInfo.feeMint === SOL_MINT) {
            totalFeeSolSmallestUnit += feeAmount;
          }
          if (step.swapInfo.label && !routeLabels.includes(step.swapInfo.label)) {
            routeLabels.push(step.swapInfo.label);
          }
        }

        const fee = totalFeeSolSmallestUnit / Math.pow(10, SOL_DECIMALS);
        const priceImpact = parseFloat(quote.priceImpactPct || '0');

        console.log(
          `🪐 [Jupiter] Quote: ${amountIn} ${inputSymbol} → ${outputAmount.toFixed(6)} ${outputSymbol} (impact: ${priceImpact}%)`,
        );

        const result: QuoteResult = {
          inputAmount: amountIn,
          outputAmount,
          inputSymbol: inputSymbol.toUpperCase(),
          outputSymbol: outputSymbol.toUpperCase(),
          priceImpact,
          fee,
          feeUsd: 0,
          minimumReceived,
          route: routeLabels,
          rawQuote: quote,
          source: 'jupiter',
        };
        return result;
      },
    );

    const wantBestOf =
      !extra?.jupiterOnly &&
      isBestOfSwapEnabled() &&
      !!extra?.userPublicKey;

    if (!wantBestOf) {
      return jupiterPromise;
    }

    const titanPromise = fetchTitanExecutableQuote({
      inputMint: inputToken.address,
      outputMint: outputToken.address,
      amount: amountInSmallestUnit.toString(),
      userPublicKey: extra!.userPublicKey!,
      slippageBps,
    }).then((executable) => {
      if (!executable) return null;
      const outRaw = titanOutAmountRaw(executable.route);
      const inRaw = titanInAmountRaw(executable.route);
      const outputAmount = baseUnitsToScaledUiAmount(outRaw, outputToken.decimals, outputMultiplier);
      const inputAmountUi = baseUnitsToScaledUiAmount(inRaw, inputToken.decimals, inputMultiplier);
      const slipBps = Number(executable.route.slippageBps ?? slippageBps);
      const minimumReceived = outputAmount * (1 - Math.max(0, slipBps) / 10_000);
      const result: QuoteResult = {
        inputAmount: inputAmountUi || amountIn,
        outputAmount,
        inputSymbol: inputSymbol.toUpperCase(),
        outputSymbol: outputSymbol.toUpperCase(),
        // Titan does not report pool impact — never fake 0% (that skipped safety).
        priceImpact: null,
        fee: 0,
        feeUsd: 0,
        minimumReceived,
        route: titanRouteLabels(executable.route, executable.provider),
        rawQuote: null,
        source: 'titan',
        titanExecutable: executable,
      };
      console.log(
        `🟣 [Titan] Quote (${executable.provider}): ${amountIn} ${inputSymbol} → ${outputAmount.toFixed(6)} ${outputSymbol}`,
      );
      return result;
    });

    const [jupiterSettled, titanSettled] = await Promise.allSettled([jupiterPromise, titanPromise]);
    const jupiterQuote =
      jupiterSettled.status === 'fulfilled' ? jupiterSettled.value : null;
    const titanQuote =
      titanSettled.status === 'fulfilled' ? titanSettled.value : null;

    if (jupiterSettled.status === 'rejected' && !titanQuote) {
      throw jupiterSettled.reason;
    }

    if (jupiterQuote && titanQuote) {
      const jNet = netOutAfterWhaileFee(jupiterQuote.outputAmount);
      const tNet = netOutAfterWhaileFee(titanQuote.outputAmount);
      if (tNet > jNet) {
        // Keep Jupiter wire quote as emergency fallback + borrow its impact signal.
        return {
          ...titanQuote,
          rawQuote: jupiterQuote.rawQuote,
          priceImpact: jupiterQuote.priceImpact,
        };
      }
      console.log(
        `🪐 [BestOf] Jupiter wins (${jNet.toFixed(6)} ≥ Titan ${tNet.toFixed(6)} net after Whaile fee)`,
      );
      return jupiterQuote;
    }

    if (titanQuote) {
      console.warn('[BestOf] Jupiter failed; using Titan quote');
      return titanQuote;
    }

    if (jupiterQuote) {
      console.warn('[BestOf] Titan unavailable; using Jupiter quote');
      return jupiterQuote;
    }

    return null;
  }

  /**
   * Build an unsigned Jupiter swap VersionedTransaction (no sign / send).
   * Used by theme-basket Jito bundles so many legs share one approval + blockhash.
   */
  async buildSwapTransaction(
    quote: JupiterQuoteResponse | QuoteResult,
    userPublicKey: string,
    opts?: { refreshBlockhash?: boolean },
  ): Promise<
    | { ok: true; transaction: VersionedTransaction; blockhash: string; lastValidBlockHeight: number }
    | { ok: false; error: string }
  > {
    const quoteResult = isQuoteResult(quote) ? quote : null;
    const jupiterWire: JupiterQuoteResponse | null = quoteResult
      ? quoteResult.rawQuote
      : (quote as JupiterQuoteResponse);

    if (quoteResult?.source === 'jupiter-v2' || isSwapV2Wire(jupiterWire)) {
      return { ok: false, error: 'Este ativo é negociado por uma rota própria e não entra em transações agrupadas.' };
    }
    if (quoteResult?.source === 'titan' && !jupiterWire) {
      return {
        ok: false,
        error: 'Cesta atômica exige cotação Jupiter (Titan sem wire quote).',
      };
    }
    if (!jupiterWire) {
      return { ok: false, error: 'Cotação inválida para montar a transação.' };
    }

    try {
      console.log('🪐 [Jupiter] Building swap transaction (no send)...', { userPublicKey });

      const swapData = await callJupiterProxy('swap', {
        quoteResponse: jupiterWire,
        userPublicKey,
        wrapAndUnwrapSol: true,
        dynamicComputeUnitLimit: true,
        prioritizationFeeLamports: {
          priorityLevelWithMaxLamports: {
            maxLamports: 1_500_000,
            priorityLevel: 'veryHigh',
          },
        },
      }, 20000);

      const { swapTransaction } = swapData;
      if (!swapTransaction) {
        return { ok: false, error: 'Jupiter não retornou transação. Tente novamente.' };
      }

      const transaction = VersionedTransaction.deserialize(
        Buffer.from(swapTransaction, 'base64'),
      );

      let blockhash: string;
      let lastValidBlockHeight: number;
      if (opts?.refreshBlockhash !== false) {
        const fresh = await this.getConnection().getLatestBlockhash('confirmed');
        blockhash = fresh.blockhash;
        lastValidBlockHeight = fresh.lastValidBlockHeight;
        transaction.message.recentBlockhash = blockhash;
      } else {
        blockhash = transaction.message.recentBlockhash;
        lastValidBlockHeight = 0;
      }

      return { ok: true, transaction, blockhash, lastValidBlockHeight };
    } catch (buildErr: any) {
      console.error('[Jupiter] Build failed:', buildErr);
      return {
        ok: false,
        error: buildErr.message?.includes('demorou')
          ? 'Jupiter demorou para responder. Tente novamente.'
          : `Não foi possível preparar a transação: ${buildErr.message || 'erro desconhecido'}`,
      };
    }
  }

  /**
   * Build and execute a swap transaction via Jupiter API proxy.
   *
   * Reliability rules:
   *  - Blockhash is ALWAYS fetched fresh per call (never cached).
   *  - Build / sign / send / confirm are wrapped in dedicated try/catch
   *    so silent failures become explicit errors.
   *  - Confirmation has a hard 30s timeout (Promise.race), then a final
   *    status check before deciding success/failure.
   */
  async executeSwap(
    quote: JupiterQuoteResponse | QuoteResult,
    userPublicKey: string,
    signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>,
    onSignatureSent?: (txSignature: string) => void
  ): Promise<JupiterSwapResult> {
    const quoteResult = isQuoteResult(quote) ? quote : null;
    const jupiterWire: JupiterQuoteResponse | null = quoteResult
      ? quoteResult.rawQuote
      : (quote as JupiterQuoteResponse);

    // Swap V2 path (new stocks and ETFs): signed order goes to /execute through the server.
    if (quoteResult?.source === 'jupiter-v2') {
      return executeSwapV2(callJupiterProxy, quoteResult, userPublicKey, signTransaction, onSignatureSent);
    }
    if (isSwapV2Wire(jupiterWire)) {
      return { success: false, error: 'Cotação inválida para execução.' };
    }

    // Titan path: assemble from portal instructions. On build failure, fresh Jupiter requote+execute.
    if (quoteResult?.source === 'titan' && quoteResult.titanExecutable) {
      try {
        console.log('🟣 [Titan] Building swap transaction...', {
          userPublicKey,
          provider: quoteResult.titanExecutable.provider,
        });
        const built = await buildTitanSwapTransaction(quoteResult.titanExecutable, userPublicKey);
        return await this.sendSignedSwap(
          built.transaction,
          built.blockhash,
          built.lastValidBlockHeight,
          signTransaction,
          onSignatureSent,
          'Titan',
        );
      } catch (titanBuildErr: any) {
        console.warn('[Titan] Build failed; falling back to fresh Jupiter quote', titanBuildErr);
        try {
          const fresh = await this.getQuote(
            quoteResult.inputSymbol,
            quoteResult.outputSymbol,
            quoteResult.inputAmount,
            50,
            { userPublicKey, jupiterOnly: true, priority: true },
          );
          if (!fresh?.rawQuote) {
            return {
              success: false,
              error: titanBuildErr?.message?.includes('demorou')
                ? 'Titan demorou e a Jupiter também falhou. Tente novamente.'
                : `Titan falhou e não houve fallback Jupiter: ${titanBuildErr?.message || 'erro'}`,
            };
          }
          return this.executeSwap(fresh.rawQuote, userPublicKey, signTransaction, onSignatureSent);
        } catch (fallbackErr: any) {
          return {
            success: false,
            error: `Titan falhou e o fallback Jupiter também: ${fallbackErr?.message || titanBuildErr?.message || 'erro'}`,
          };
        }
      }
    }

    if (!jupiterWire) {
      return { success: false, error: 'Cotação inválida para execução.' };
    }

    const built = await this.buildSwapTransaction(jupiterWire, userPublicKey);
    if (built.ok === false) {
      return { success: false, error: built.error };
    }

    return this.sendSignedSwap(
      built.transaction,
      built.blockhash,
      built.lastValidBlockHeight,
      signTransaction,
      onSignatureSent,
      'Jupiter',
    );
  }

  private async sendSignedSwap(
    transaction: VersionedTransaction,
    blockhash: string,
    lastValidBlockHeight: number,
    signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>,
    onSignatureSent: ((txSignature: string) => void) | undefined,
    label: string,
  ): Promise<JupiterSwapResult> {

    // 2) Sign with Privy
    let signedTransaction: VersionedTransaction;
    try {
      console.log(`🪐 [${label}] Signing transaction...`);
      signedTransaction = await signTransaction(transaction);
    } catch (signErr: any) {
      console.error(`[${label}] Signing failed:`, signErr);
      const msg = String(signErr?.message || '').toLowerCase();
      if (msg.includes('user rejected') || msg.includes('rejected') || msg.includes('cancel')) {
        return { success: false, error: 'Transação cancelada pelo usuário' };
      }
      return { success: false, error: `Erro ao assinar: ${signErr.message || 'tente novamente'}` };
    }

    // 3) Send raw transaction
    let txSignature: string;
    try {
      console.log(`🪐 [${label}] Sending transaction...`);
      const rawTransaction = signedTransaction.serialize();
      txSignature = await this.getConnection().sendRawTransaction(rawTransaction, {
        skipPreflight: true,
        maxRetries: 3,
      });
      console.log(`🪐 [${label}] Transaction sent: ${txSignature}`);
    } catch (sendErr: any) {
      console.error(`[${label}] sendRawTransaction failed:`, sendErr);
      const raw = String(sendErr?.message || '');
      const lower = raw.toLowerCase();
      if (lower.includes('blockhash not found') || lower.includes('block height exceeded')) {
        return { success: false, error: 'A janela da transação expirou antes do envio. Tente novamente.' };
      }
      if (lower.includes('insufficient') || lower.includes('insufficient funds')) {
        return { success: false, error: 'Saldo insuficiente para completar a troca (incluindo taxas).' };
      }
      if (lower.includes('already been processed') || lower.includes('already processed')) {
        return { success: false, error: 'Transação já processada. Verifique sua carteira.' };
      }
      if (lower.includes('failed to fetch') || lower.includes('network')) {
        return { success: false, error: 'Falha de rede ao enviar transação. Verifique sua conexão.' };
      }
      return { success: false, error: `Falha ao enviar transação: ${raw || 'erro desconhecido'}` };
    }

    // Notify caller immediately so the UI can transition (modal close toast)
    try { onSignatureSent?.(txSignature); } catch (cbErr) { console.warn(`[${label}] onSignatureSent callback error:`, cbErr); }

    // 4) Confirm with hard 30s timeout
    const CONFIRM_TIMEOUT_MS = 30_000;
    try {
      const confirmation = await Promise.race([
        this.getConnection().confirmTransaction(
          { signature: txSignature, blockhash, lastValidBlockHeight },
          'confirmed'
        ),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('CONFIRM_TIMEOUT')), CONFIRM_TIMEOUT_MS)
        ),
      ]);

      if (confirmation && (confirmation as any).value?.err) {
        const onchainErr = (confirmation as any).value.err;
        console.error(`[${label}] Transaction failed on-chain:`, onchainErr);
        return { success: false, error: parseInstructionError(onchainErr, txSignature), txSignature };
      }

      console.log(`✅ [${label}] Swap confirmed: ${txSignature}`);
      return { success: true, txSignature };
    } catch (confirmErr: any) {
      // Timeout or RPC error — do a final status check before giving up.
      console.warn(`[${label}] Confirmation issue (${confirmErr.message}), doing final status check...`);
      try {
        const { value } = await this.getConnection().getSignatureStatuses([txSignature]);
        const status = value?.[0];
        if (status?.err) {
          return { success: false, error: parseInstructionError(status.err, txSignature), txSignature };
        }
        if (status?.confirmationStatus === 'confirmed' || status?.confirmationStatus === 'finalized') {
          console.log(`✅ [${label}] Swap confirmed (final check): ${txSignature}`);
          return { success: true, txSignature };
        }
      } catch (statusErr) {
        console.warn(`[${label}] Final status check failed:`, statusErr);
      }
      return {
        success: false,
        error: `Transação enviada mas não confirmada em 30s. Verifique no Solscan: https://solscan.io/tx/${txSignature}`,
        txSignature,
      };
    }
  }
}

/**
 * Parse Solana InstructionError into user-friendly message
 */
function parseInstructionError(err: any, txSig?: string): string {
  const solscanLink = txSig ? `https://solscan.io/tx/${txSig}` : '';
  try {
    const errStr = JSON.stringify(err);
    // Common Solana program error codes
    if (errStr.includes('0x1771') || errStr.includes('SlippageToleranceExceeded') || errStr.includes('6001')) {
      return 'Slippage excedido — o preço mudou durante a troca. Tente novamente ou aumente o slippage.';
    }
    if (errStr.includes('0x1') || errStr.includes('InsufficientFunds') || errStr.includes('insufficient')) {
      return 'Saldo insuficiente para completar a troca (incluindo taxas de rede).';
    }
    if (errStr.includes('0x0') && errStr.includes('Custom')) {
      return 'A rota de troca expirou. Tente novamente para obter uma nova cotação.';
    }
    if (errStr.includes('AccountNotFound') || errStr.includes('AccountInUse')) {
      return 'Conta de token não encontrada. Tente novamente — ela será criada automaticamente.';
    }
    if (errStr.includes('ProgramFailedToComplete') || errStr.includes('ComputationalBudgetExceeded')) {
      return 'A transação excedeu o limite de computação. Tente com um valor menor.';
    }
  } catch {}
  return `A transação falhou na rede.${solscanLink ? ` Verifique: ${solscanLink}` : ''}`;
}

export const jupiterService = new JupiterService();
