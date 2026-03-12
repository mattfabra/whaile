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
  'BTC': '9n4nbM75f5Ui33ZbPYXn59EwSgE8CGsHtAeTH5YFeJ9E', // Wrapped BTC (Sollet)
  'WBTC': '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh', // WBTC (Portal)
  'ETH': '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs', // ETH (Wormhole)
  'WETH': '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs',
  'BONK': 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  'JUP': 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
  'RAY': '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
  'ORCA': 'orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE',
  'MSOL': 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So',
  'JITOSOL': 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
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

    const endpoints = [
      'https://tokens.jup.ag/tokens?tags=verified',
      'https://token.jup.ag/strict',
      'https://token.jup.ag/all',
      'https://cache.jup.ag/tokens',
    ];

    const errors: Array<{ url: string; reason: string; elapsed: number }> = [];

    for (let i = 0; i < endpoints.length; i++) {
      const url = endpoints[i];
      const start = Date.now();
      console.log(`🪐 [Jupiter][TokenList] Attempt ${i + 1}/${endpoints.length}: ${url}`);

      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 15000);

        const response = await fetch(url, {
          signal: controller.signal,
          mode: 'cors',
        });
        clearTimeout(timeout);

        if (!response.ok) {
          const bodySnippet = await response.text().catch(() => '');
          const reason = `http_error status=${response.status} body=${bodySnippet.slice(0, 200)}`;
          const elapsed = Date.now() - start;
          console.warn(`🪐 [Jupiter][TokenList] Failed ${url} reason=${reason} elapsed=${elapsed}ms`);
          errors.push({ url, reason, elapsed });
          continue;
        }

        const data = await response.json();
        const elapsed = Date.now() - start;

        if (!Array.isArray(data) || data.length === 0) {
          const reason = `parse_error: response is ${Array.isArray(data) ? 'empty array' : typeof data}`;
          console.warn(`🪐 [Jupiter][TokenList] Failed ${url} reason=${reason} elapsed=${elapsed}ms`);
          errors.push({ url, reason, elapsed });
          continue;
        }

        // Validate minimum fields on first token
        const sample = data[0];
        if (!sample.address || !sample.symbol) {
          const reason = `parse_error: missing required fields (address/symbol) in token object`;
          console.warn(`🪐 [Jupiter][TokenList] Failed ${url} reason=${reason} elapsed=${elapsed}ms`);
          errors.push({ url, reason, elapsed });
          continue;
        }

        // Normalize: ensure decimals and name exist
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

        console.log(`✅ [Jupiter][TokenList] Success from ${url} count=${this.tokenList.length} elapsed=${elapsed}ms`);
        return this.tokenList;

      } catch (error: any) {
        const elapsed = Date.now() - start;
        let reason = 'unknown';

        if (error.name === 'AbortError') {
          reason = 'timeout (15s)';
        } else if (error instanceof TypeError || error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
          reason = `cors_or_network: ${error.message}`;
        } else {
          reason = `${error.name}: ${error.message}`;
        }

        console.warn(`🪐 [Jupiter][TokenList] Failed ${url} reason=${reason} elapsed=${elapsed}ms`);
        errors.push({ url, reason, elapsed });
      }
    }

    // All endpoints failed
    console.warn('❌ [Jupiter][TokenList] All endpoints failed, using fallback list. Summary:');
    errors.forEach((e, i) => console.warn(`  ${i + 1}. ${e.url} → ${e.reason} (${e.elapsed}ms)`));

    const fallback = this.getFallbackTokens();
    this.tokenList = fallback;
    this.tokenListLoaded = true;
    return fallback;
  }

  private getFallbackTokens(): JupiterTokenInfo[] {
    return [
      { address: 'So11111111111111111111111111111111111111112', symbol: 'SOL', name: 'Solana', decimals: 9, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png' },
      { address: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', symbol: 'USDT', name: 'Tether USD', decimals: 6, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB/logo.svg' },
      { address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', symbol: 'USDC', name: 'USD Coin', decimals: 6, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png' },
      { address: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh', symbol: 'WBTC', name: 'Wrapped BTC (Portal)', decimals: 8, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh/logo.png' },
      { address: '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs', symbol: 'WETH', name: 'Wrapped Ether (Wormhole)', decimals: 8, logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs/logo.png' },
      { address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', name: 'Bonk', decimals: 5 },
      { address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP', name: 'Jupiter', decimals: 6 },
      { address: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R', symbol: 'RAY', name: 'Raydium', decimals: 6 },
      { address: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So', symbol: 'MSOL', name: 'Marinade Staked SOL', decimals: 9 },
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
      
      // Return minimal info from known mints
      return {
        address: knownMint,
        symbol: upperSymbol,
        name: upperSymbol,
        decimals: upperSymbol === 'SOL' ? 9 : 6,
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

      console.log(`🪐 [Jupiter] Getting quote: ${amountIn} ${inputSymbol} → ${outputSymbol}`);

      const response = await fetch(`${JUPITER_API_BASE}/quote?${params.toString()}`);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('[Jupiter] Quote API error:', errorText);
        return null;
      }

      const quote: JupiterQuoteResponse = await response.json();

      // Calculate output amount in human-readable units
      const outputAmount = parseInt(quote.outAmount) / Math.pow(10, outputToken.decimals);
      const minimumReceived = parseInt(quote.otherAmountThreshold) / Math.pow(10, outputToken.decimals);
      
      // Calculate total fees from route plan
      let totalFeeSmallestUnit = 0;
      const routeLabels: string[] = [];
      
      for (const step of quote.routePlan) {
        totalFeeSmallestUnit += parseInt(step.swapInfo.feeAmount);
        if (!routeLabels.includes(step.swapInfo.label)) {
          routeLabels.push(step.swapInfo.label);
        }
      }

      const fee = totalFeeSmallestUnit / Math.pow(10, inputToken.decimals);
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
    } catch (error) {
      console.error('[Jupiter] Quote error:', error);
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
      console.log('🪐 [Jupiter] Building swap transaction...');

      // 1. Get serialized swap transaction from Jupiter
      const swapResponse = await fetch(`${JUPITER_API_BASE}/swap`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteResponse: quote,
          userPublicKey,
          wrapAndUnwrapSol: true,
          dynamicComputeUnitLimit: true,
          prioritizationFeeLamports: 'auto',
        }),
      });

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
