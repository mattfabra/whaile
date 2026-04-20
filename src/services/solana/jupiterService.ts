/**
 * Jupiter API Integration Service (v2 — rewritten)
 * All API calls proxied through Supabase Edge Function.
 * Uses direct fetch instead of supabase.functions.invoke for reliable error handling.
 */

import { Connection, VersionedTransaction } from '@solana/web3.js';

const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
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
  'jitoSOL': 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
  'JITOSOL': 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
  'bSOL': 'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1',
  'BSOL': 'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1',
};

/**
 * Call jupiter-proxy edge function using direct fetch (not supabase SDK).
 * This gives us full control over error extraction.
 */
async function callJupiterProxy(endpoint: string, params: Record<string, any>, timeoutMs = 10000): Promise<any> {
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

    const data = await response.json();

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

    if (amountInSmallestUnit <= 0) return null;

    console.log(`🪐 [Jupiter] Getting quote: ${amountIn} ${inputSymbol} → ${outputSymbol}`);

    const quote: JupiterQuoteResponse = await callJupiterProxy('quote', {
      inputMint: inputToken.address,
      outputMint: outputToken.address,
      amount: amountInSmallestUnit.toString(),
      slippageBps: slippageBps.toString(),
      swapMode: 'ExactIn',
    }, 10000);

    const outputAmount = parseInt(quote.outAmount) / Math.pow(10, outputToken.decimals);
    const minimumReceived = parseInt(quote.otherAmountThreshold) / Math.pow(10, outputToken.decimals);
    
    const SOL_MINT = 'So11111111111111111111111111111111111111112';
    const SOL_DECIMALS = 9;
    let totalFeeSolSmallestUnit = 0;
    const routeLabels: string[] = [];
    
    for (const step of (quote.routePlan || [])) {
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
    signTransaction: (tx: VersionedTransaction) => Promise<VersionedTransaction>,
    onSignatureSent?: (txSignature: string) => void
  ): Promise<JupiterSwapResult> {
    try {
      console.log('🪐 [Jupiter] Building swap transaction...', { userPublicKey });

      const swapData = await callJupiterProxy('swap', {
        quoteResponse: quote,
        userPublicKey,
        wrapAndUnwrapSol: true,
        dynamicComputeUnitLimit: true,
        prioritizationFeeLamports: 'auto',
      }, 20000);

      const { swapTransaction } = swapData;

      const transactionBuffer = Buffer.from(swapTransaction, 'base64');
      const transaction = VersionedTransaction.deserialize(transactionBuffer);

      console.log('🪐 [Jupiter] Signing transaction...');
      let signedTransaction: VersionedTransaction;
      try {
        signedTransaction = await signTransaction(transaction);
      } catch (signErr: any) {
        console.error('[Jupiter] Signing failed:', signErr);
        if (signErr.message?.includes('User rejected') || signErr.message?.includes('rejected')) {
          return { success: false, error: 'Transação cancelada pelo usuário' };
        }
        return { success: false, error: `Erro ao assinar: ${signErr.message || 'Tente novamente'}` };
      }

      console.log('🪐 [Jupiter] Sending transaction...');
      const rawTransaction = signedTransaction.serialize();
      const txSignature = await this.connection.sendRawTransaction(rawTransaction, {
        skipPreflight: true,
        maxRetries: 3,
      });

      console.log(`🪐 [Jupiter] Transaction sent: ${txSignature}`);
      // Notify caller immediately so the UI can transition (modal close → toast)
      try { onSignatureSent?.(txSignature); } catch (cbErr) { console.warn('[Jupiter] onSignatureSent callback error:', cbErr); }

      // Poll with getSignatureStatuses every 2s for up to 60s
      const POLL_INTERVAL = 2000;
      const MAX_POLLS = 30; // 60s total
      let confirmed = false;

      for (let i = 0; i < MAX_POLLS; i++) {
        await new Promise(r => setTimeout(r, POLL_INTERVAL));
        try {
          const { value } = await this.connection.getSignatureStatuses([txSignature]);
          const status = value?.[0];
          if (status) {
            if (status.err) {
              console.error('[Jupiter] Transaction failed on-chain:', status.err);
              const errMsg = parseInstructionError(status.err, txSignature);
              return { success: false, error: errMsg, txSignature };
            }
            if (status.confirmationStatus === 'confirmed' || status.confirmationStatus === 'finalized') {
              confirmed = true;
              break;
            }
          }
        } catch (pollErr) {
          console.warn(`[Jupiter] Poll error (attempt ${i + 1}):`, pollErr);
        }
      }

      if (!confirmed) {
        // Tx was sent but confirmation timed out — treat as success with warning
        console.warn(`⚠️ [Jupiter] Confirmation timeout for ${txSignature}`);
        return { success: true, txSignature };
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
