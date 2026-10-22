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

import { SWAP_TOKEN_CATALOG } from './swapTokenCatalog';
import { JUPITER_EARN } from '@/services/solana/jupiterEarnRules';

export interface KnownToken {
  address: string; // Solana mint address (base58)
  symbol: string;
  name: string;
  decimals: number;
  logoUrl?: string;
  isWrappedNative?: boolean;
  isProjectToken?: boolean;
  /**
   * Tokens que representam posições de investimento na Whaile
   * (Staking, Renda Real, Lending collateral). Não devem aparecer
   * como "tokens" no Personal Portfolio — só nas seções de investimento.
   */
  isInvestmentToken?: boolean;
}

// Tokens conhecidos na Solana (mainnet-beta)
export const SOLANA_KNOWN_TOKENS: KnownToken[] = [
  { address: JUPITER_EARN.receipt, symbol: 'jlUSDC', name: 'Jupiter Lend USDC', decimals: 6, isInvestmentToken: true },
  {
    address: 'So11111111111111111111111111111111111111112',
    symbol: 'SOL',
    name: 'Solana',
    decimals: 9,
    isWrappedNative: true,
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
    // Maple Finance syrupUSDC — exibido como "Crédito Privado Americano"
    address: 'AvZZF1YaZDziPY2RCK4oJrRVrbN3mTD9NL24hPeaZeUj',
    symbol: 'syrupUSDC',
    name: 'Crédito Privado Americano',
    decimals: 6,
    isInvestmentToken: true,
  },
  {
    // Ondo Finance USDY — exibido como "Dólar Rendendo" (Treasuries tokenizadas)
    address: 'A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6',
    symbol: 'USDY',
    name: 'Dólar Rendendo',
    decimals: 6,
    isInvestmentToken: true,
  },
  {
    // Paxos Gold — exibido como "Ouro Digital" (RWA, lastreado em ouro físico LBMA)
    address: '5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW',
    symbol: 'PAXG',
    name: 'Ouro Digital',
    decimals: 6,
    isInvestmentToken: true,
  },
  {
    // Kamino Reserve Collateral (USDC) — "Dólar Rendendo"
    address: 'B8V6WVjPxW1UGwVDfxH2d2r8SyT4cqn7dQRK6XneVa7D',
    symbol: 'kUSDC',
    name: 'Dólar Rendendo',
    decimals: 6,
    isInvestmentToken: true,
  },
  {
    address: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So',
    symbol: 'mSOL',
    name: 'Marinade Staked SOL',
    decimals: 9,
    isInvestmentToken: true,
  },
  {
    address: 'cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij',
    symbol: 'cbBTC',
    name: 'Coinbase Wrapped BTC',
    decimals: 8,
  },
  {
    // Mesmo contrato usado em Comprar Tokens e na Liquidez Bitcoin.
    // Símbolo 'BTC' mantém a identidade que o resto do app já usa.
    address: '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh',
    symbol: 'BTC',
    name: 'Bitcoin',
    decimals: 8,
  },
  {
    address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    symbol: 'JUP',
    name: 'Jupiter',
    decimals: 6,
  },
  {
    address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    symbol: 'BONK',
    name: 'Bonk',
    decimals: 5,
  },
  {
    address: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
    symbol: 'RAY',
    name: 'Raydium',
    decimals: 6,
  },
  {
    address: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',
    symbol: 'PYTH',
    name: 'Pyth Network',
    decimals: 6,
  },
  {
    address: 'rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof',
    symbol: 'RNDR',
    name: 'Render',
    decimals: 8,
  },
  {
    address: 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn',
    symbol: 'jitoSOL',
    name: 'Jito Staked SOL',
    decimals: 9,
    isInvestmentToken: true,
  },
  {
    address: 'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1',
    symbol: 'bSOL',
    name: 'BlazeStake Staked SOL',
    decimals: 9,
    isInvestmentToken: true,
  },
];

for (const token of SWAP_TOKEN_CATALOG) {
  SOLANA_KNOWN_TOKENS.push({ ...token, logoUrl: token.logoURI });
}

// xStocks (Backed Finance) — ações tokenizadas. Registradas aqui para que
// apareçam no Personal Portfolio com nome, símbolo e ícone corretos.
import { XSTOCKS } from './xstocks';
for (const s of XSTOCKS) {
  SOLANA_KNOWN_TOKENS.push({
    address: s.mint,
    symbol: s.symbol,
    name: s.name,
    decimals: s.decimals,
  });
}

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
  'MSOL': 190,
  'JUP': 1.2,
  'WHAI': 0.10,
  'BTC': 95000,
  'WBTC': 95000,
  'ETH': 3500,
  'WETH': 3500,
  'BONK': 0.000025,
  'RAY': 2.5,
  'PYTH': 0.4,
  'RNDR': 7,
  'JITOSOL': 190,
  'BSOL': 185,
};

export const getTokenPrice = (symbol: string): number => {
  return MOCK_TOKEN_PRICES[symbol.toUpperCase()] || 0;
};
