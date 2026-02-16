import { ContractConfig } from "@/types/contracts";

// Mainnet configuration
export const MAINNET_CONFIG: ContractConfig = {
  chainId: 1,
  rpcUrl: "https://eth-mainnet.g.alchemy.com/v2/demo",
  contracts: {
    factory: "",
    router: "",
    token: "",
    governance: "",
    treasury: ""
  }
};

// Testnet configuration (Sepolia)
export const TESTNET_CONFIG: ContractConfig = {
  chainId: 11155111,
  rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com",
  contracts: {
    factory: "",
    router: "",
    token: "",
    governance: "",
    treasury: ""
  }
};

// Development configuration (local)
export const DEV_CONFIG: ContractConfig = {
  chainId: 31337,
  rpcUrl: "http://localhost:8545",
  contracts: {
    factory: "",
    router: "",
    token: "",
    governance: "",
    treasury: ""
  }
};

export function getContractConfig(): ContractConfig {
  const env = process.env.NODE_ENV;
  
  if (env === 'development') {
    return DEV_CONFIG;
  }
  
  // Default to testnet for now
  return TESTNET_CONFIG;
}

export const SUPPORTED_TOKENS = [
  {
    address: "",
    symbol: "WETH",
    name: "Wrapped Ether",
    decimals: 18,
    logoURI: "https://tokens.1inch.io/0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2.png"
  },
  {
    address: "",
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    logoURI: "https://tokens.1inch.io/0xa0b86a33e6441c1a0cf0f03080a4b73c8a36f0f7.png"
  },
  {
    address: "",
    symbol: "USDT",
    name: "Tether USD",
    decimals: 6,
    logoURI: "https://tokens.1inch.io/0xdac17f958d2ee523a2206206994597c13d831ec7.png"
  },
  {
    address: "",
    symbol: "DAI",
    name: "Dai Stablecoin",
    decimals: 18,
    logoURI: "https://tokens.1inch.io/0x6b175474e89094c44da98b954eedeac495271d0f.png"
  },
  {
    address: "",
    symbol: "WBTC",
    name: "Wrapped BTC",
    decimals: 8,
    logoURI: "https://tokens.1inch.io/0x2260fac5e5542a773aa44fbcfedf7c193bc2c599.png"
  }
];
