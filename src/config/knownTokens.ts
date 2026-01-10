
// Tokens conhecidos por rede para sincronização automática de saldo
export interface KnownToken {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoUrl?: string;
}

export const KNOWN_TOKENS: Record<number, KnownToken[]> = {
  // Sepolia Testnet
  11155111: [
    {
      address: '0x814cba55bcC89E95505fbC81E6a3F417135051D2',
      symbol: 'WHAI',
      name: 'Whaile Token',
      decimals: 18
    },
    {
      address: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14',
      symbol: 'WETH',
      name: 'Wrapped Ether',
      decimals: 18
    }
  ],
  // Ethereum Mainnet (para futuro)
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
      decimals: 18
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

// Preços mock para tokens de teste (Sepolia)
export const MOCK_TOKEN_PRICES: Record<string, number> = {
  'ETH': 3500,
  'WETH': 3500,
  'WHAI': 0.10, // $0.10 por WHAI token
  'USDC': 1,
  'USDT': 1
};

export const getTokenPrice = (symbol: string): number => {
  return MOCK_TOKEN_PRICES[symbol] || 0;
};
