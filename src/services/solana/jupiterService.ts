/**
 * Jupiter API V6 Integration Service
 * Handles token quotes and swap execution on Solana via Jupiter aggregator.
 */

import { Connection, VersionedTransaction, PublicKey } from '@solana/web3.js';

const JUPITER_API_BASE = 'https://quote-api.jup.ag/v6';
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
      feeAmount: string;
      feeMint: string;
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
  fee: number; // in input token units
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

class JupiterService {
  private connection: Connection;
  private tokenList: JupiterTokenInfo[] = [];
  private tokenListLoaded = false;

  constructor() {
    this.connection = new Connection(SOLANA_RPC_URL, 'confirmed');
  }

  /**
   * Get Solana Connection instance
   */
  getConnection(): Connection {
    return this.connection;
  }

  /**
   * Get the mint address for a given token symbol
   */
  getTokenMint(symbol: string): string | null {
    return TOKEN_MINTS[symbol.toUpperCase()] || null;
  }

  /**
   * Load Jupiter verified token list
   */
  async loadTokenList(): Promise<JupiterTokenInfo[]> {
    if (this.tokenListLoaded && this.tokenList.length > 0) {
      return this.tokenList;
    }

    const url = 'https://tokens.jup.ag/tokens?tags=verified';
    const start = Date.now();
    console.log(`🪐 [Jupiter][TokenList] Fetching: ${url}`);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(url, { signal: controller.signal, mode: 'cors' });
      clearTimeout(timeout);

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0 || !data[0].address) {
        throw new Error('Invalid response format');
      }

      this.tokenList = data.map((t: any) => ({
        address: t.address,
        symbol: t.symbol,
        name: t.name || t.symbol,
        decimals: t.decimals ?? 6,
        logoURI: t.logoURI || t.logo_uri || undefined,
      }));
      this.tokenListLoaded = true;

      for (const token of this.tokenList) {
        if (!TOKEN_MINTS[token.symbol.toUpperCase()]) {
          TOKEN_MINTS[token.symbol.toUpperCase()] = token.address;
        }
      }

      console.log(`✅ [Jupiter][TokenList] Loaded ${this.tokenList.length} tokens in ${Date.now() - start}ms`);
      return this.tokenList;
    } catch (error: any) {
      console.warn(`❌ [Jupiter][TokenList] Failed (${Date.now() - start}ms): ${error.message}. Using fallback.`);
      const fallback = this.getFallbackTokens();
      this.tokenList = fallback;
      this.tokenListLoaded = true;
      return fallback;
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

  /**
   * Find token info by symbol from the loaded token list
   */
  findTokenBySymbol(symbol: string): JupiterTokenInfo | null {
    const upperSymbol = symbol.toUpperCase();
    
    // First check our known mints
    const knownMint = TOKEN_MINTS[upperSymbol];
    if (knownMint) {
      const fromList = this.tokenList.find(t => t.address === knownMint);
      if (fromList) return fromList;
      
      // Return minimal info from known mints with correct decimals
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

    // Search loaded token list
    return this.tokenList.find(
      t => t.symbol.toUpperCase() === upperSymbol
    ) || null;
  }

  /**
   * Get swap quote from Jupiter V6 API
   */
  async getQuote(
    inputSymbol: string,
    outputSymbol: string,
    amountIn: number,
    slippageBps: number = 50 // 0.5% default
  ): Promise<QuoteResult | null> {
    try {
      const inputToken = this.findTokenBySymbol(inputSymbol);
      const outputToken = this.findTokenBySymbol(outputSymbol);

      if (!inputToken || !outputToken) {
        console.error(`[Jupiter] Token not found: ${!inputToken ? inputSymbol : outputSymbol}`);
        return null;
      }

      // Convert amount to lamports/smallest unit
      const amountInSmallestUnit = Math.floor(amountIn * Math.pow(10, inputToken.decimals));

      if (amountInSmallestUnit <= 0) {
        return null;
      }

      const params = new URLSearchParams({
        inputMint: inputToken.address,
        outputMint: outputToken.address,
        amount: amountInSmallestUnit.toString(),
        slippageBps: slippageBps.toString(),
        swapMode: 'ExactIn',
      });

      const url = `${JUPITER_API_BASE}/quote?${params.toString()}`;
      console.log(`🪐 [Jupiter] Getting quote: ${amountIn} ${inputSymbol} → ${outputSymbol}`);
      console.log(`🪐 [Jupiter] URL: ${url}`);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

      let response: Response;
      try {
        response = await fetch(url, { signal: controller.signal });
      } finally {
        clearTimeout(timeout);
      }
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[Jupiter] Quote API error (HTTP ${response.status}):`, errorText);
        return null;
      }

      const quote: JupiterQuoteResponse = await response.json();

      // Calculate output amount in human-readable units
      const outputAmount = parseInt(quote.outAmount) / Math.pow(10, outputToken.decimals);
      const minimumReceived = parseInt(quote.otherAmountThreshold) / Math.pow(10, outputToken.decimals);
      
      // Calculate total fees per feeMint, then convert to SOL
      const SOL_MINT = 'So11111111111111111111111111111111111111112';
      const SOL_DECIMALS = 9;
      let totalFeeSolSmallestUnit = 0;
      const routeLabels: string[] = [];
      
      for (const step of quote.routePlan) {
        const feeAmount = parseInt(step.swapInfo.feeAmount);
        // Only sum fees denominated in SOL; skip others (LP fees already reflected in output)
        if (step.swapInfo.feeMint === SOL_MINT) {
          totalFeeSolSmallestUnit += feeAmount;
        }
        if (!routeLabels.includes(step.swapInfo.label)) {
          routeLabels.push(step.swapInfo.label);
        }
      }

      const fee = totalFeeSolSmallestUnit / Math.pow(10, SOL_DECIMALS);
      const priceImpact = parseFloat(quote.priceImpactPct);

      console.log(`🪐 [Jupiter] Quote: ${amountIn} ${inputSymbol} → ${outputAmount.toFixed(6)} ${outputSymbol} (impact: ${priceImpact}%)`);

      return {
        inputAmount: amountIn,
        outputAmount,
        inputSymbol: inputSymbol.toUpperCase(),
        outputSymbol: outputSymbol.toUpperCase(),
        priceImpact,
        fee,
        feeUsd: 0, // Will be calculated by the caller if needed
        minimumReceived,
        route: routeLabels,
        rawQuote: quote,
      };
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.error('[Jupiter] Quote timeout (10s exceeded)');
      } else {
        console.error('[Jupiter] Quote error:', error.message || error);
      }
      return null;
    }
  }

  /**
   * Build and execute a swap transaction via Jupiter V6 API
   * 
   * @param quote - The raw quote response from getQuote
   * @param userPublicKey - The user's Solana wallet public key
   * @param signTransaction - Function to sign the transaction (from Privy/wallet)
   */
  async executeSwap(
    quote: JupiterQuoteResponse,
    userPublicKey: string,
    signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>
  ): Promise<JupiterSwapResult> {
    try {
      console.log('🪐 [Jupiter] Building swap transaction...', { userPublicKey, inputMint: quote.inputMint, outputMint: quote.outputMint });

      const swapController = new AbortController();
      const swapTimeout = setTimeout(() => swapController.abort(), 15000); // 15s timeout

      // 1. Get serialized swap transaction from Jupiter
      let swapResponse: Response;
      try {
        swapResponse = await fetch(`${JUPITER_API_BASE}/swap`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: swapController.signal,
          body: JSON.stringify({
            quoteResponse: quote,
            userPublicKey,
            wrapAndUnwrapSol: true,
            dynamicComputeUnitLimit: true,
            prioritizationFeeLamports: 'auto',
          }),
        });
      } finally {
        clearTimeout(swapTimeout);
      }

      if (!swapResponse.ok) {
        const errorText = await swapResponse.text();
        console.error('[Jupiter] Swap API error:', errorText);
        return { success: false, error: 'Não foi possível preparar a transação' };
      }

      const { swapTransaction } = await swapResponse.json();

      // 2. Deserialize the transaction
      const transactionBuffer = Buffer.from(swapTransaction, 'base64');
      const transaction = VersionedTransaction.deserialize(transactionBuffer);

      // 3. Sign the transaction using the user's wallet
      console.log('🪐 [Jupiter] Signing transaction...');
      const signedTransaction = await signTransaction(transaction);

      // 4. Send the transaction to Solana
      console.log('🪐 [Jupiter] Sending transaction...');
      const rawTransaction = signedTransaction.serialize();
      const txSignature = await this.connection.sendRawTransaction(rawTransaction, {
        skipPreflight: true,
        maxRetries: 3,
      });

      console.log(`🪐 [Jupiter] Transaction sent: ${txSignature}`);

      // 5. Confirm the transaction
      const confirmation = await this.connection.confirmTransaction(txSignature, 'confirmed');

      if (confirmation.value.err) {
        console.error('[Jupiter] Transaction failed:', confirmation.value.err);
        return { success: false, error: 'A transação falhou na rede' };
      }

      console.log(`✅ [Jupiter] Swap confirmed: ${txSignature}`);
      return { success: true, txSignature };

    } catch (error: any) {
      console.error('[Jupiter] Swap execution error:', error);
      
      // User-friendly error messages
      if (error.message?.includes('User rejected')) {
        return { success: false, error: 'Transação cancelada pelo usuário' };
      }
      if (error.message?.includes('insufficient funds') || error.message?.includes('Insufficient')) {
        return { success: false, error: 'Saldo insuficiente para completar a troca' };
      }
      
      return { success: false, error: 'Algo deu errado, tente novamente' };
    }
  }
}

export const jupiterService = new JupiterService();
