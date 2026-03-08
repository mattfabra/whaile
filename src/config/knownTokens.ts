/**
 * CONFIG: Known Tokens — Solana
 * 
 * Tokens conhecidos na rede Solana para exibição e cotação.
 * 
 * REGRAS:
 * 1. Saldos são lidos via Solana RPC (getBalance para SOL, getTokenAccountsByOwner para SPL)
 * 2. Preços são obtidos via Jupiter API
 * 3. Endereços usam formato base58 (Solana mint addresses)
 */

export interface KnownToken {
  address: string; // Solana mint address (base58)
  symbol: string;
  name: string;
  decimals: number;
  logoUrl?: string;
  isWrappedNative?: boolean;
  isProjectToken?: boolean;
}

// Tokens conhecidos na Solana (mainnet-beta)
export const SOLANA_KNOWN_TOKENS: KnownToken[] = [
  {
    address: 'So11111111111111111111111111111111111111112',
    symbol: 'SOL',
    name: 'Solana',
    decimals: 9,
    isWrappedNative: true, // Wrapped SOL
  },
  {
    address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    symbol: 'USDC',
    name: 'USD Coin',
    decimals: 6,
  },
  {
    address: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    symbol: 'USDT',
    name: 'Tether USD',
    decimals: 6,
  },
  {
    address: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So',
    symbol: 'mSOL',
    name: 'Marinade Staked SOL',
    decimals: 9,
  },
  {
    address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    symbol: 'JUP',
    name: 'Jupiter',
    decimals: 6,
  },
];

// Indexado por "chainId" para compatibilidade — Solana usa 0
export const KNOWN_TOKENS: Record<number, KnownToken[]> = {
  0: SOLANA_KNOWN_TOKENS,
};

// Helpers
export const getKnownTokens = (_chainId?: number): KnownToken[] => {
  return SOLANA_KNOWN_TOKENS;
};

export const isKnownToken = (_chainId: number, address: string): boolean => {
  return SOLANA_KNOWN_TOKENS.some(t => t.address === address);
};

export const getWrappedNativeAddress = (_chainId?: number): string => {
  return 'So11111111111111111111111111111111111111112';
};

export const getProjectToken = (_chainId?: number): KnownToken | null => {
  return SOLANA_KNOWN_TOKENS.find(t => t.isProjectToken) || null;
};

// Preços de referência (fallback quando Jupiter não responder)
export const MOCK_TOKEN_PRICES: Record<string, number> = {
  'SOL': 180,
  'USDC': 1,
  'USDT': 1,
  'mSOL': 190,
  'JUP': 1.2,
  'WHAI': 0.10,
  'BTC': 95000,
};

export const getTokenPrice = (symbol: string): number => {
  return MOCK_TOKEN_PRICES[symbol.toUpperCase()] || 0;
};
