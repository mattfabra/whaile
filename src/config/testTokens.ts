/**
 * CONFIG: Test Tokens — Solana
 * 
 * Placeholder para tokens de teste na Solana Devnet (futuramente).
 * Atualmente vazio pois a rede ativa é Solana Mainnet.
 */

export interface TestToken {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoUrl?: string;
  mintable: boolean;
  faucetUrl?: string;
}

export const SEPOLIA_TEST_TOKENS: TestToken[] = [];
export const SEPOLIA_FAUCETS: { name: string; url: string; description: string }[] = [];

export interface TestPool {
  name: string;
  token0: string;
  token1: string;
  token0Address: string;
  token1Address: string;
  hasLiquidity: boolean;
  pairAddress?: string;
}

export const SEPOLIA_TEST_POOLS: TestPool[] = [];

export const getTestTokenBySymbol = (_symbol: string): TestToken | undefined => undefined;
export const getTestTokenByAddress = (_address: string): TestToken | undefined => undefined;
export const getMintableTokens = (): TestToken[] => [];
export const hasTestPool = (_t0: string, _t1: string): boolean => false;
export const getPoolForTokens = (_t0: string, _t1: string): TestPool | undefined => undefined;
