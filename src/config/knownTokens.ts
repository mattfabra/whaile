/**
 * CONFIG: Known Tokens
 * 
 * Tokens conhecidos por rede para sincronização automática de saldo.
 * 
 * REGRAS IMUTÁVEIS (CADEADO):
 * 1. ETH nativo é lido via provider.getBalance()
 * 2. Tokens ERC-20 são lidos via contract.balanceOf()
 * 3. WHAI e WETH são tokens fundamentais da WhAiLe DEX
 * 4. Preços são mock apenas para testnet
 */

export interface KnownToken {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoUrl?: string;
  isWrappedNative?: boolean;
  isProjectToken?: boolean;
}

export const KNOWN_TOKENS: Record<number, KnownToken[]> = {
  // Sepolia Testnet (REDE PRINCIPAL DE TESTES)
  11155111: [
    {
      address: '0x814cba55bcC89E95505fbC81E6a3F417135051D2',
      symbol: 'WHAI',
      name: 'Whaile Token',
      decimals: 18,
      isProjectToken: true
    },
    {
      address: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14',
      symbol: 'WETH',
      name: 'Wrapped Ether',
      decimals: 18,
      isWrappedNative: true
    },
    // Tokens de teste adicionais
    {
      address: '0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8',
      symbol: 'tUSDC',
      name: 'Test USDC',
      decimals: 6
    },
    {
      address: '0xFF34B3d4Aee8ddCd6F9AFFFB6Fe49bD371b8a357',
      symbol: 'tDAI',
      name: 'Test DAI',
      decimals: 18
    },
    {
      address: '0x779877A7B0D9E8603169DdbD7836e478b4624789',
      symbol: 'tLINK',
      name: 'Test Chainlink',
      decimals: 18
    }
  ],
  // Ethereum Mainnet
  1: [
    {
      address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
      symbol: 'USDC',
      name: 'USD Coin',
      decimals: 6
    },
    {
      address: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
      symbol: 'USDT',
      name: 'Tether USD',
      decimals: 6
    },
    {
      address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
      symbol: 'WETH',
      name: 'Wrapped Ether',
      decimals: 18,
      isWrappedNative: true
    }
  ],
  // BSC Mainnet
  56: [
    {
      address: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c',
      symbol: 'WBNB',
      name: 'Wrapped BNB',
      decimals: 18,
      isWrappedNative: true
    },
    {
      address: '0x55d398326f99059fF775485246999027B3197955',
      symbol: 'USDT',
      name: 'Tether USD',
      decimals: 18
    }
  ],
  // BSC Testnet
  97: [
    {
      address: '0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd',
      symbol: 'WBNB',
      name: 'Wrapped BNB',
      decimals: 18,
      isWrappedNative: true
    }
  ]
};

// Helper para obter tokens por chainId
export const getKnownTokens = (chainId: number): KnownToken[] => {
  return KNOWN_TOKENS[chainId] || [];
};

// Helper para verificar se um token é conhecido
export const isKnownToken = (chainId: number, address: string): boolean => {
  const tokens = getKnownTokens(chainId);
  return tokens.some(t => t.address.toLowerCase() === address.toLowerCase());
};

// Helper para obter endereço WETH/WBNB por rede
export const getWrappedNativeAddress = (chainId: number): string | null => {
  const tokens = getKnownTokens(chainId);
  const wrapped = tokens.find(t => t.isWrappedNative);
  return wrapped?.address || null;
};

// Helper para obter token do projeto (WHAI)
export const getProjectToken = (chainId: number): KnownToken | null => {
  const tokens = getKnownTokens(chainId);
  return tokens.find(t => t.isProjectToken) || null;
};

// ═══════════════════════════════════════════════════════════════════
// PREÇOS MOCK (APENAS PARA TESTNET)
// Em produção, usar oracle de preços real (Chainlink, etc)
// ═══════════════════════════════════════════════════════════════════
export const MOCK_TOKEN_PRICES: Record<string, number> = {
  'ETH': 3500,
  'WETH': 3500,
  'BNB': 600,
  'WBNB': 600,
  'MATIC': 0.8,
  'WMATIC': 0.8,
  'WHAI': 0.10, // $0.10 por WHAI token
  'USDC': 1,
  'USDT': 1,
  'tUSDC': 1,
  'tDAI': 1,
  'tLINK': 15,
  'DAI': 1,
  'BTC': 95000,
  'LINK': 15,
  'SOL': 180,
  'ADA': 0.45,
  'AVAX': 35,
  'DOT': 7,
  'XRP': 2.2
};

export const getTokenPrice = (symbol: string): number => {
  return MOCK_TOKEN_PRICES[symbol.toUpperCase()] || 0;
};
