/**
 * Jupiter API Integration Service
 * All API calls are proxied through Supabase Edge Function to avoid CORS/DNS issues.
 */

import { Connection, VersionedTransaction, PublicKey } from '@solana/web3.js';
import { supabase } from '@/integrations/supabase/client';

const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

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

export interface QuoteResult {
  inputAmount: number;
  outputAmount: number;
  inputSymbol: string;
  outputSymbol: string;
  priceImpact: number;
  fee: number;
  feeUsd: number;
  minimumReceived: number;
  route: string[];
  rawQuote: JupiterQuoteResponse;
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
};

/**
 * Helper: call jupiter-proxy edge function with proper error extraction
 */
async function callJupiterProxy(endpoint: string, params: Record<string, any>): Promise<any> {
  console.log(`🪐 [Jupiter][Proxy] Calling edge function: ${endpoint}`, params);

  const { data, error } = await supabase.functions.invoke('jupiter-proxy', {
    body: { endpoint, params },
  });

  if (error) {
    // The Supabase SDK puts the response body in different places depending on version:
    // - Recent SDK: `data` may still contain the JSON body even on error
    // - Older SDK: body is in `error.context` as a Response object
    let errorMessage = 'Jupiter proxy call failed';
    try {
      if (data?.error) {
        errorMessage = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
      } else if ((error as any).context && typeof (error as any).context?.json === 'function') {
        // FunctionsHttpError: extract body from the Response in error.context
        const body = await (error as any).context.json();
        errorMessage = body?.error || body?.message || JSON.stringify(body);
      } else if (error.message) {
        errorMessage = error.message;
      }
    } catch {
      errorMessage = error.message || 'Jupiter proxy call failed';
    }
    console.error(`❌ [Jupiter][Proxy] Edge function error:`, errorMessage, { data, error });
    throw new Error(errorMessage);
  }

  if (data?.error) {
    const msg = typeof data.error === 'string' ? data.error : JSON.stringify(data.error);
    console.error(`❌ [Jupiter][Proxy] Jupiter API error:`, msg);
    throw new Error(msg);
  }

  return data;
}

class JupiterService {
  private connection: Connection;
  private tokenList: JupiterTokenInfo[] = [];
  private tokenListLoaded = false;

  constructor() {
    this.connection = new Connection(SOLANA_RPC_URL, 'confirmed');
  }

  getConnection(): Connection {
    return this.connection;
  }

  getTokenMint(symbol: string): string | null {
    return TOKEN_MINTS[symbol.toUpperCase()] || null;
  }

  /**
   * Load Jupiter verified token list.
   * Uses fallback tokens immediately, then tries to enrich via proxy in background.
   */
  async loadTokenList(): Promise<JupiterTokenInfo[]> {
    if (this.tokenListLoaded && this.tokenList.length > 0) {
      return this.tokenList;
    }

    // Always start with fallback tokens so dropdown is immediately usable
    const fallback = this.getFallbackTokens();
    this.tokenList = fallback;
    this.tokenListLoaded = true;

    // Enrich in background (best-effort, don't block)
    this.enrichTokenListFromProxy().catch((err) => {
      console.warn(`[Jupiter][TokenList] Background enrichment failed: ${err.message}`);
    });

    return this.tokenList;
  }

  private async enrichTokenListFromProxy(): Promise<void> {
    try {
      const data = await callJupiterProxy('tokens', { query: 'verified' });

      if (Array.isArray(data) && data.length > 0 && (data[0]?.address || data[0]?.id)) {
        const mapped: JupiterTokenInfo[] = data
          .filter((t: any) => t.isVerified !== false) // only verified
          .map((t: any) => ({
            address: t.address || t.id || t.mint,
            symbol: t.symbol,
            name: t.name || t.symbol,
            decimals: t.decimals ?? 6,
            logoURI: t.logoURI || t.logo_uri || t.icon || undefined,
          }));

        // Merge: keep fallback tokens, add new ones
        const existingAddresses = new Set(this.tokenList.map(t => t.address));
        for (const token of mapped) {
          if (!existingAddresses.has(token.address)) {
            this.tokenList.push(token);
            existingAddresses.add(token.address);
          }
          // Also register in TOKEN_MINTS
          if (!TOKEN_MINTS[token.symbol.toUpperCase()]) {
            TOKEN_MINTS[token.symbol.toUpperCase()] = token.address;
          }
        }
        console.log(`✅ [Jupiter][TokenList] Enriched to ${this.tokenList.length} tokens`);
      }
    } catch (err: any) {
      // Non-critical, fallback tokens are already loaded
      console.warn(`[Jupiter][TokenList] Enrichment error: ${err.message}`);
    }
  }

  private getFallbackTokens(): JupiterTokenInfo[] {
    return [
      { address: 'So11111111111111111111111111111111111111112', symbol: 'SOL', name: 'Solana', decimals: 9, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png' },
      { address: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', symbol: 'USDT', name: 'Tether USD', decimals: 6, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB/logo.svg' },
      { address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC', name: 'USD Coin', decimals: 6, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png' },
      { address: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh', symbol: 'WBTC', name: 'Bitcoin', decimals: 8, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh/logo.png' },
      { address: '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs', symbol: 'WETH', name: 'Ethereum', decimals: 8, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs/logo.png' },
      { address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk', decimals: 5, logoURI: 'https://arweave.net/hQiPZOsRZXGXBJd_82PhVdlM_hACsT_q6wqwf5cSY7I' },
      { address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP', name: 'Jupiter', decimals: 6, logoURI: 'https://static.jup.ag/jup/icon.png' },
      { address: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R', symbol: 'RAY', name: 'Raydium', decimals: 6, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R/logo.png' },
      { address: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3', symbol: 'PYTH', name: 'Pyth Network', decimals: 6, logoURI: 'https://pyth.network/token.png' },
      { address: 'rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof', symbol: 'RNDR', name: 'Render', decimals: 8, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof/logo.png' },
    ];
  }

  findTokenBySymbol(symbol: string): JupiterTokenInfo | null {
    const upperSymbol = symbol.toUpperCase();
    
    const knownMint = TOKEN_MINTS[upperSymbol];
    if (knownMint) {
      const fromList = this.tokenList.find(t => t.address === knownMint);
      if (fromList) return fromList;
      
      const KNOWN_DECIMALS: Record<string, number> = {
        SOL: 9, USDC: 6, USDT: 6, WBTC: 8, BTC: 8, WETH: 8, ETH: 8,
        BONK: 5, JUP: 6, RAY: 6, PYTH: 6, RNDR: 8,
      };
      return {
        address: knownMint,
        symbol: upperSymbol,
        name: upperSymbol,
        decimals: KNOWN_DECIMALS[upperSymbol] ?? 6,
      };
    }

    return this.tokenList.find(
      t => t.symbol.toUpperCase() === upperSymbol
    ) || null;
  }

  /**
   * Get swap quote from Jupiter API via proxy
   */
  async getQuote(
    inputSymbol: string,
    outputSymbol: string,
    amountIn: number,
    slippageBps: number = 50
  ): Promise<QuoteResult | null> {
    const inputToken = this.findTokenBySymbol(inputSymbol);
    const outputToken = this.findTokenBySymbol(outputSymbol);

    if (!inputToken || !outputToken) {
      throw new Error(`Token não encontrado: ${!inputToken ? inputSymbol : outputSymbol}`);
    }

    const amountInSmallestUnit = Math.floor(amountIn * Math.pow(10, inputToken.decimals));

    if (amountInSmallestUnit <= 0) {
      return null;
    }

    console.log(`🪐 [Jupiter] Getting quote via proxy: ${amountIn} ${inputSymbol} → ${outputSymbol}`);

    const quote: JupiterQuoteResponse = await callJupiterProxy('quote', {
      inputMint: inputToken.address,
      outputMint: outputToken.address,
      amount: amountInSmallestUnit.toString(),
      slippageBps: slippageBps.toString(),
      swapMode: 'ExactIn',
    });

    const outputAmount = parseInt(quote.outAmount) / Math.pow(10, outputToken.decimals);
    const minimumReceived = parseInt(quote.otherAmountThreshold) / Math.pow(10, outputToken.decimals);
    
    const SOL_MINT = 'So11111111111111111111111111111111111111112';
    const SOL_DECIMALS = 9;
    let totalFeeSolSmallestUnit = 0;
    const routeLabels: string[] = [];
    
    for (const step of quote.routePlan) {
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

    console.log(`🪐 [Jupiter] Quote: ${amountIn} ${inputSymbol} → ${outputAmount.toFixed(6)} ${outputSymbol} (impact: ${priceImpact}%)`);

    return {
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
    };
  }

  /**
   * Build and execute a swap transaction via Jupiter API proxy
   */
  async executeSwap(
    quote: JupiterQuoteResponse,
    userPublicKey: string,
    signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>
  ): Promise<JupiterSwapResult> {
    try {
      console.log('🪐 [Jupiter] Building swap transaction via proxy...', { userPublicKey });

      const swapData = await callJupiterProxy('swap', {
        quoteResponse: quote,
        userPublicKey,
        wrapAndUnwrapSol: true,
        dynamicComputeUnitLimit: true,
        prioritizationFeeLamports: 'auto',
      });

      const { swapTransaction } = swapData;

      const transactionBuffer = Buffer.from(swapTransaction, 'base64');
      const transaction = VersionedTransaction.deserialize(transactionBuffer);

      console.log('🪐 [Jupiter] Signing transaction...');
      const signedTransaction = await signTransaction(transaction);

      console.log('🪐 [Jupiter] Sending transaction...');
      const rawTransaction = signedTransaction.serialize();
      const txSignature = await this.connection.sendRawTransaction(rawTransaction, {
        skipPreflight: true,
        maxRetries: 3,
      });

      console.log(`🪐 [Jupiter] Transaction sent: ${txSignature}`);

      const confirmation = await this.connection.confirmTransaction(txSignature, 'confirmed');

      if (confirmation.value.err) {
        console.error('[Jupiter] Transaction failed:', confirmation.value.err);
        return { success: false, error: 'A transação falhou na rede' };
      }

      console.log(`✅ [Jupiter] Swap confirmed: ${txSignature}`);
      return { success: true, txSignature };

    } catch (error: any) {
      console.error('[Jupiter] Swap execution error:', error);
      
      if (error.message?.includes('User rejected')) {
        return { success: false, error: 'Transação cancelada pelo usuário' };
      }
      if (error.message?.includes('insufficient funds') || error.message?.includes('Insufficient')) {
        return { success: false, error: 'Saldo insuficiente para completar a troca' };
      }
      
      return { success: false, error: error.message || 'Algo deu errado, tente novamente' };
    }
  }
}

export const jupiterService = new JupiterService();
