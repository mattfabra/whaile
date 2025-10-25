import { ethers } from 'ethers';
import { 
  WHAILE_TOKEN_ABI, 
  WHAILE_ROUTER_ABI, 
  WHAILE_FACTORY_ABI,
  WHAILE_PAIR_ABI,
  LIQUIDITY_MINING_ABI 
} from './abis';
import { getContractAddresses, isContractDeployed } from '@/config/contractAddresses';

export class WhaileContractsService {
  private provider: ethers.Provider | null = null;
  private signer: ethers.Signer | null = null;
  private chainId: number | null = null;

  /**
   * Initialize the service with provider and signer
   */
  async initialize(provider: ethers.Provider, signer?: ethers.Signer) {
    this.provider = provider;
    this.signer = signer || null;
    
    const network = await provider.getNetwork();
    this.chainId = Number(network.chainId);
    
    if (!isContractDeployed(this.chainId)) {
      throw new Error(`Contracts not deployed on chain ${this.chainId}`);
    }
  }

  /**
   * Check if service is initialized
   */
  private ensureInitialized() {
    if (!this.provider || !this.chainId) {
      throw new Error('WhaileContractsService not initialized');
    }
  }

  /**
   * Get contract addresses for current chain
   */
  private getAddresses() {
    this.ensureInitialized();
    const addresses = getContractAddresses(this.chainId!);
    if (!addresses) {
      throw new Error(`No contract addresses for chain ${this.chainId}`);
    }
    return addresses;
  }

  // ========== WhaileToken Contract ==========

  /**
   * Get WhaileToken contract instance
   */
  getTokenContract(withSigner: boolean = false): ethers.Contract {
    this.ensureInitialized();
    const addresses = this.getAddresses();
    const signerOrProvider = withSigner && this.signer ? this.signer : this.provider!;
    return new ethers.Contract(addresses.WhaileToken, WHAILE_TOKEN_ABI, signerOrProvider);
  }

  /**
   * Get token balance
   */
  async getTokenBalance(address: string): Promise<string> {
    const contract = this.getTokenContract();
    const balance = await contract.balanceOf(address);
    return ethers.formatEther(balance);
  }

  /**
   * Get voting power
   */
  async getVotingPower(address: string): Promise<string> {
    const contract = this.getTokenContract();
    const votes = await contract.getVotes(address);
    return ethers.formatEther(votes);
  }

  /**
   * Delegate voting power
   */
  async delegate(delegatee: string): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) throw new Error('Signer required');
    const contract = this.getTokenContract(true);
    return await contract.delegate(delegatee);
  }

  /**
   * Approve token spending
   */
  async approveToken(spender: string, amount: string): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) throw new Error('Signer required');
    const contract = this.getTokenContract(true);
    const amountWei = ethers.parseEther(amount);
    return await contract.approve(spender, amountWei);
  }

  // ========== WhaileRouter Contract ==========

  /**
   * Get WhaileRouter contract instance
   */
  getRouterContract(withSigner: boolean = false): ethers.Contract {
    this.ensureInitialized();
    const addresses = this.getAddresses();
    const signerOrProvider = withSigner && this.signer ? this.signer : this.provider!;
    return new ethers.Contract(addresses.WhaileRouter, WHAILE_ROUTER_ABI, signerOrProvider);
  }

  /**
   * Get swap quote
   */
  async getSwapQuote(amountIn: string, path: string[]): Promise<string[]> {
    const contract = this.getRouterContract();
    const amountInWei = ethers.parseEther(amountIn);
    const amounts = await contract.getAmountsOut(amountInWei, path);
    return amounts.map((amt: bigint) => ethers.formatEther(amt));
  }

  /**
   * Execute token swap
   */
  async swapExactTokensForTokens(
    amountIn: string,
    amountOutMin: string,
    path: string[],
    deadline: number = Math.floor(Date.now() / 1000) + 1200 // 20 minutes
  ): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) throw new Error('Signer required');
    const contract = this.getRouterContract(true);
    const to = await this.signer.getAddress();
    
    const amountInWei = ethers.parseEther(amountIn);
    const amountOutMinWei = ethers.parseEther(amountOutMin);
    
    return await contract.swapExactTokensForTokens(
      amountInWei,
      amountOutMinWei,
      path,
      to,
      deadline
    );
  }

  /**
   * Add liquidity
   */
  async addLiquidity(
    tokenA: string,
    tokenB: string,
    amountADesired: string,
    amountBDesired: string,
    slippage: number = 0.5 // 0.5%
  ): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) throw new Error('Signer required');
    const contract = this.getRouterContract(true);
    const to = await this.signer.getAddress();
    
    const amountAWei = ethers.parseEther(amountADesired);
    const amountBWei = ethers.parseEther(amountBDesired);
    
    // Calculate minimum amounts with slippage
    const slippageFactor = (100 - slippage) / 100;
    const amountAMin = (amountAWei * BigInt(Math.floor(slippageFactor * 100))) / 100n;
    const amountBMin = (amountBWei * BigInt(Math.floor(slippageFactor * 100))) / 100n;
    
    const deadline = Math.floor(Date.now() / 1000) + 1200; // 20 minutes
    
    return await contract.addLiquidity(
      tokenA,
      tokenB,
      amountAWei,
      amountBWei,
      amountAMin,
      amountBMin,
      to,
      deadline
    );
  }

  /**
   * Remove liquidity
   */
  async removeLiquidity(
    tokenA: string,
    tokenB: string,
    liquidity: string,
    slippage: number = 0.5
  ): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) throw new Error('Signer required');
    const contract = this.getRouterContract(true);
    const to = await this.signer.getAddress();
    
    const liquidityWei = ethers.parseEther(liquidity);
    
    // Get reserves to calculate minimum amounts
    const reserves = await contract.getReserves(tokenA, tokenB);
    const slippageFactor = (100 - slippage) / 100;
    
    const amountAMin = (reserves[0] * BigInt(Math.floor(slippageFactor * 100))) / 100n;
    const amountBMin = (reserves[1] * BigInt(Math.floor(slippageFactor * 100))) / 100n;
    
    const deadline = Math.floor(Date.now() / 1000) + 1200;
    
    return await contract.removeLiquidity(
      tokenA,
      tokenB,
      liquidityWei,
      amountAMin,
      amountBMin,
      to,
      deadline
    );
  }

  /**
   * Get pair reserves
   */
  async getReserves(tokenA: string, tokenB: string): Promise<{ reserveA: string; reserveB: string }> {
    const contract = this.getRouterContract();
    const reserves = await contract.getReserves(tokenA, tokenB);
    return {
      reserveA: ethers.formatEther(reserves[0]),
      reserveB: ethers.formatEther(reserves[1])
    };
  }

  // ========== WhaileFactory Contract ==========

  /**
   * Get WhaileFactory contract instance
   */
  getFactoryContract(): ethers.Contract {
    this.ensureInitialized();
    const addresses = this.getAddresses();
    return new ethers.Contract(addresses.WhaileFactory, WHAILE_FACTORY_ABI, this.provider!);
  }

  /**
   * Get pair address
   */
  async getPairAddress(tokenA: string, tokenB: string): Promise<string> {
    const contract = this.getFactoryContract();
    return await contract.getPair(tokenA, tokenB);
  }

  /**
   * Check if pair exists
   */
  async pairExists(tokenA: string, tokenB: string): Promise<boolean> {
    const pairAddress = await this.getPairAddress(tokenA, tokenB);
    return pairAddress !== ethers.ZeroAddress;
  }

  /**
   * Create a new pair
   */
  async createPair(tokenA: string, tokenB: string): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) throw new Error('Signer required');
    this.ensureInitialized();
    const addresses = this.getAddresses();
    const factory = new ethers.Contract(addresses.WhaileFactory, WHAILE_FACTORY_ABI, this.signer);
    return await factory.createPair(tokenA, tokenB);
  }

  // ========== WhailePair Contract ==========

  /**
   * Get pair contract instance
   */
  async getPairContract(tokenA: string, tokenB: string, withSigner: boolean = false): Promise<ethers.Contract> {
    const pairAddress = await this.getPairAddress(tokenA, tokenB);
    if (pairAddress === ethers.ZeroAddress) {
      throw new Error('Pair does not exist');
    }
    const signerOrProvider = withSigner && this.signer ? this.signer : this.provider!;
    return new ethers.Contract(pairAddress, WHAILE_PAIR_ABI, signerOrProvider);
  }

  /**
   * Get LP token balance
   */
  async getLPBalance(tokenA: string, tokenB: string, address: string): Promise<string> {
    const contract = await this.getPairContract(tokenA, tokenB);
    const balance = await contract.balanceOf(address);
    return ethers.formatEther(balance);
  }

  // ========== LiquidityMining Contract ==========

  /**
   * Get LiquidityMining contract instance
   */
  getMiningContract(withSigner: boolean = false): ethers.Contract {
    this.ensureInitialized();
    const addresses = this.getAddresses();
    const signerOrProvider = withSigner && this.signer ? this.signer : this.provider!;
    return new ethers.Contract(addresses.LiquidityMining, LIQUIDITY_MINING_ABI, signerOrProvider);
  }

  /**
   * Get pool info
   */
  async getPoolInfo(poolId: number) {
    const contract = this.getMiningContract();
    const info = await contract.poolInfo(poolId);
    return {
      lpToken: info[0],
      allocPoint: info[1].toString(),
      lastRewardBlock: info[2].toString(),
      accRewardPerShare: info[3].toString(),
      totalStaked: ethers.formatEther(info[4])
    };
  }

  /**
   * Get user staking info
   */
  async getUserStakingInfo(poolId: number, address: string) {
    const contract = this.getMiningContract();
    const info = await contract.userInfo(poolId, address);
    return {
      amount: ethers.formatEther(info[0]),
      rewardDebt: ethers.formatEther(info[1]),
      pendingRewards: ethers.formatEther(info[2])
    };
  }

  /**
   * Get pending rewards
   */
  async getPendingRewards(poolId: number, address: string): Promise<string> {
    const contract = this.getMiningContract();
    const pending = await contract.pendingReward(poolId, address);
    return ethers.formatEther(pending);
  }

  /**
   * Stake LP tokens
   */
  async stakeLPTokens(poolId: number, amount: string): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) throw new Error('Signer required');
    const contract = this.getMiningContract(true);
    const amountWei = ethers.parseEther(amount);
    return await contract.deposit(poolId, amountWei);
  }

  /**
   * Unstake LP tokens
   */
  async unstakeLPTokens(poolId: number, amount: string): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) throw new Error('Signer required');
    const contract = this.getMiningContract(true);
    const amountWei = ethers.parseEther(amount);
    return await contract.withdraw(poolId, amountWei);
  }

  /**
   * Claim rewards
   */
  async claimRewards(poolId: number): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) throw new Error('Signer required');
    const contract = this.getMiningContract(true);
    return await contract.claimReward(poolId);
  }
}

// Export singleton instance
export const whaileContractsService = new WhaileContractsService();
