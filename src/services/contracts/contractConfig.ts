import { ContractConfig } from "@/types/contracts";

// Mainnet configuration
export const MAINNET_CONFIG: ContractConfig = {
  chainId: 1,
  rpcUrl: "https://eth-mainnet.g.alchemy.com/v2/demo",
  contracts: {
    factory: "0x5C69bEe701ef814a2B6a3EDD4B1652CB9cc5aA6f", // Uniswap V2 Factory
    router: "0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D", // Uniswap V2 Router
    token: "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984", // UNI Token
    governance: "0x5e4be8Bc9637f0EAA1A755019e06A68ce081D58F", // Uniswap Governance
    treasury: "0x1a9C8182C09F50C8318d769245beA52c32BE35BC"
  }
};

// Testnet configuration (Sepolia)
export const TESTNET_CONFIG: ContractConfig = {
  chainId: 11155111,
  rpcUrl: "https://eth-sepolia.g.alchemy.com/v2/demo",
  contracts: {
    factory: "0x0000000000000000000000000000000000000000", // Mock addresses
    router: "0x0000000000000000000000000000000000000000",
    token: "0x0000000000000000000000000000000000000000",
    governance: "0x0000000000000000000000000000000000000000",
    treasury: "0x0000000000000000000000000000000000000000"
  }
};

// Development configuration (local)
export const DEV_CONFIG: ContractConfig = {
  chainId: 31337,
  rpcUrl: "http://localhost:8545",
  contracts: {
    factory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
    router: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
    token: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
    governance: "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9",
    treasury: "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9"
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
    address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
    symbol: "WETH",
    name: "Wrapped Ether",
    decimals: 18,
    logoURI: "https://tokens.1inch.io/0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2.png"
  },
  {
    address: "0xA0b86a33E6441c1A0CF0F03080A4B73C8A36F0F7",
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    logoURI: "https://tokens.1inch.io/0xa0b86a33e6441c1a0cf0f03080a4b73c8a36f0f7.png"
  },
  {
    address: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    symbol: "USDT",
    name: "Tether USD",
    decimals: 6,
    logoURI: "https://tokens.1inch.io/0xdac17f958d2ee523a2206206994597c13d831ec7.png"
  },
  {
    address: "0x6B175474E89094C44Da98b954EedeAC495271d0F",
    symbol: "DAI",
    name: "Dai Stablecoin",
    decimals: 18,
    logoURI: "https://tokens.1inch.io/0x6b175474e89094c44da98b954eedeac495271d0f.png"
  },
  {
    address: "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599",
    symbol: "WBTC",
    name: "Wrapped BTC",
    decimals: 8,
    logoURI: "https://tokens.1inch.io/0x2260fac5e5542a773aa44fbcfedf7c193bc2c599.png"
  }
];