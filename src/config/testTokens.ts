/**
 * CONFIG: Test Tokens for Sepolia Testnet
 * 
 * Tokens de teste para permitir operações completas na testnet.
 * 
 * REGRAS:
 * 1. Estes tokens são APENAS para teste na Sepolia
 * 2. Devem aparecer em Quick Trade, Staking, Lending
 * 3. Incluem opção de "Mint test tokens" para testes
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

// ═══════════════════════════════════════════════════════════════════
// TOKENS DE TESTE PARA SEPOLIA
// ═══════════════════════════════════════════════════════════════════

export const SEPOLIA_TEST_TOKENS: TestToken[] = [
  {
    address: '0x814cba55bcC89E95505fbC81E6a3F417135051D2',
    symbol: 'WHAI',
    name: 'Whaile Token',
    decimals: 18,
    mintable: false, // Token real do projeto
  },
  {
    address: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14',
    symbol: 'WETH',
    name: 'Wrapped Ether',
    decimals: 18,
    mintable: false, // Obtido via wrap de ETH
  },
  {
    // USDC de teste na Sepolia (Aave)
    address: '0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8',
    symbol: 'tUSDC',
    name: 'Test USDC',
    decimals: 6,
    mintable: true,
    faucetUrl: 'https://staging.aave.com/faucet/',
  },
  {
    // DAI de teste na Sepolia (Aave)
    address: '0xFF34B3d4Aee8ddCd6F9AFFFB6Fe49bD371b8a357',
    symbol: 'tDAI',
    name: 'Test DAI',
    decimals: 18,
    mintable: true,
    faucetUrl: 'https://staging.aave.com/faucet/',
  },
  {
    // LINK de teste na Sepolia
    address: '0x779877A7B0D9E8603169DdbD7836e478b4624789',
    symbol: 'tLINK',
    name: 'Test Chainlink',
    decimals: 18,
    mintable: true,
    faucetUrl: 'https://faucets.chain.link/sepolia',
  },
];

// ═══════════════════════════════════════════════════════════════════
// POOLS DE TESTE COM LIQUIDEZ
// ═══════════════════════════════════════════════════════════════════

export interface TestPool {
  name: string;
  token0: string;
  token1: string;
  token0Address: string;
  token1Address: string;
  hasLiquidity: boolean;
  pairAddress?: string;
}

export const SEPOLIA_TEST_POOLS: TestPool[] = [
  {
    name: 'WETH/WHAI',
    token0: 'WETH',
    token1: 'WHAI',
    token0Address: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14',
    token1Address: '0x814cba55bcC89E95505fbC81E6a3F417135051D2',
    hasLiquidity: true, // Pool principal do projeto
    pairAddress: '', // Será preenchido após criação
  },
];

// ═══════════════════════════════════════════════════════════════════
// FAUCETS DE ETH PARA SEPOLIA
// ═══════════════════════════════════════════════════════════════════

export const SEPOLIA_FAUCETS = [
  {
    name: 'Alchemy Sepolia Faucet',
    url: 'https://www.alchemy.com/faucets/ethereum-sepolia',
    description: 'Gratuito, requer conta Alchemy',
  },
  {
    name: 'Infura Sepolia Faucet',
    url: 'https://www.infura.io/faucet/sepolia',
    description: 'Gratuito, requer conta Infura',
  },
  {
    name: 'Chainlink Faucet',
    url: 'https://faucets.chain.link/sepolia',
    description: 'ETH + LINK, requer GitHub',
  },
  {
    name: 'QuickNode Faucet',
    url: 'https://faucet.quicknode.com/ethereum/sepolia',
    description: 'Gratuito, múltiplas redes',
  },
];

// ═══════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════

export const getTestTokenBySymbol = (symbol: string): TestToken | undefined => {
  return SEPOLIA_TEST_TOKENS.find(
    t => t.symbol.toUpperCase() === symbol.toUpperCase()
  );
};

export const getTestTokenByAddress = (address: string): TestToken | undefined => {
  return SEPOLIA_TEST_TOKENS.find(
    t => t.address.toLowerCase() === address.toLowerCase()
  );
};

export const getMintableTokens = (): TestToken[] => {
  return SEPOLIA_TEST_TOKENS.filter(t => t.mintable);
};

export const hasTestPool = (token0: string, token1: string): boolean => {
  return SEPOLIA_TEST_POOLS.some(
    pool =>
      (pool.token0 === token0 && pool.token1 === token1) ||
      (pool.token0 === token1 && pool.token1 === token0)
  );
};

export const getPoolForTokens = (token0: string, token1: string): TestPool | undefined => {
  return SEPOLIA_TEST_POOLS.find(
    pool =>
      (pool.token0 === token0 && pool.token1 === token1) ||
      (pool.token0 === token1 && pool.token1 === token0)
  );
};
