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
  network?: string;
}

export interface SwapQuote {
  amountIn: string;
  amountOut: string;
  priceImpact: number;
  slippage: number;
  fee: string;
  route: string[];
  minimumReceived: string;
  priceSource?: 'chainlink' | 'pool' | 'coingecko' | 'database' | 'fallback';
  priceConfidence?: number;
  routeSteps?: RouteStep[];
  routeConfidence?: number;
}

export interface RouteStep {
  poolId: string;
  tokenIn: string;
  tokenOut: string;
  amountIn: string;
  amountOut: string;
  priceImpact: number;
  fee: string;
  poolAddress?: string;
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
  proposer_id: string;
  status: 'active' | 'succeeded' | 'defeated' | 'executed';
  for_votes: string;
  against_votes: string;
  total_votes: string;
  start_block: number;
  end_block: number;
  execution_delay: number;
  actions: any[];
  created_at: string;
  updated_at: string;
  executed_at?: string;
}

export interface GovernanceVote {
  id: string;
  proposal_id: string;
  voter_id: string;
  support: boolean;
  voting_power: number;
  reason?: string;
  created_at: string;
}

export interface GovernanceDelegation {
  id: string;
  delegator_id: string;
  delegate_id: string;
  voting_power: string;
  created_at: string;
  updated_at: string;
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