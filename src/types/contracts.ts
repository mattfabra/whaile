export interface TokenInfo {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
}

export interface LiquidityPool {
  id: string;
  token0: TokenInfo;
  token1: TokenInfo;
  reserve0: string;
  reserve1: string;
  totalSupply: string;
  fee: number;
  apy: number;
  tvl: number;
  volume24h: number;
  myLiquidity?: string;
  myShare?: number;
}

export interface SwapQuote {
  amountIn: string;
  amountOut: string;
  priceImpact: number;
  slippage: number;
  fee: string;
  route: string[];
  minimumReceived: string;
}

export interface LiquidityPosition {
  poolId: string;
  token0Amount: string;
  token1Amount: string;
  lpTokens: string;
  share: number;
  value: number;
  rewards: string;
}

export interface GovernanceProposal {
  id: string;
  title: string;
  description: string;
  proposer: string;
  status: 'active' | 'succeeded' | 'defeated' | 'executed';
  forVotes: string;
  againstVotes: string;
  startBlock: number;
  endBlock: number;
  executionDelay: number;
}

export interface ContractConfig {
  chainId: number;
  rpcUrl: string;
  contracts: {
    factory: string;
    router: string;
    token: string;
    governance: string;
    treasury: string;
  };
}