import { ethers } from 'ethers';
import { WHAILE_STAKING_ABI } from './abis';

export interface StakingPosition {
  amount: string;
  stakedAt: number;
  unlockAt: number;
  pendingRewards: string;
  multiplier: number;
}

export interface LockPeriodConfig {
  duration: number;
  multiplier: number;
  baseAPY: number;
}

class StakingContractService {
  private provider: ethers.Provider | null = null;
  private signer: ethers.Signer | null = null;
  private stakingAddress: string = '';

  initialize(provider: ethers.Provider, signer?: ethers.Signer, stakingAddress?: string) {
    this.provider = provider;
    this.signer = signer || null;
    if (stakingAddress) {
      this.stakingAddress = stakingAddress;
    }
  }

  private ensureInitialized() {
    if (!this.provider || !this.stakingAddress) {
      throw new Error('StakingContractService not initialized');
    }
  }

  private getContract(withSigner: boolean = false): ethers.Contract {
    this.ensureInitialized();
    const signerOrProvider = withSigner && this.signer ? this.signer : this.provider;
    return new ethers.Contract(this.stakingAddress, WHAILE_STAKING_ABI, signerOrProvider);
  }

  async getTotalStaked(): Promise<string> {
    const contract = this.getContract();
    const total = await contract.totalStaked();
    return ethers.formatEther(total);
  }

  async getRewardPerSecond(): Promise<string> {
    const contract = this.getContract();
    const rate = await contract.rewardPerSecond();
    return ethers.formatEther(rate);
  }

  async getUserStakeCount(address: string): Promise<number> {
    const contract = this.getContract();
    const count = await contract.getUserStakeCount(address);
    return Number(count);
  }

  async getUserStake(address: string, positionId: number): Promise<StakingPosition> {
    const contract = this.getContract();
    const [amount, stakedAt, unlockAt, pendingRewards, multiplier] = await contract.getUserStake(address, positionId);
    
    return {
      amount: ethers.formatEther(amount),
      stakedAt: Number(stakedAt),
      unlockAt: Number(unlockAt),
      pendingRewards: ethers.formatEther(pendingRewards),
      multiplier: Number(multiplier)
    };
  }

  async getAllUserStakes(address: string): Promise<StakingPosition[]> {
    const count = await this.getUserStakeCount(address);
    const stakes: StakingPosition[] = [];
    
    for (let i = 0; i < count; i++) {
      const stake = await this.getUserStake(address, i);
      if (parseFloat(stake.amount) > 0) {
        stakes.push(stake);
      }
    }
    
    return stakes;
  }

  async getPendingRewards(address: string, positionId: number): Promise<string> {
    const contract = this.getContract();
    const rewards = await contract.getPendingRewards(address, positionId);
    return ethers.formatEther(rewards);
  }

  async getLockPeriodConfig(periodId: number): Promise<LockPeriodConfig> {
    const contract = this.getContract();
    const [duration, multiplier, baseAPY] = await contract.lockPeriods(periodId);
    
    return {
      duration: Number(duration),
      multiplier: Number(multiplier),
      baseAPY: Number(baseAPY)
    };
  }

  async stake(amount: string, lockPeriodId: number): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) {
      throw new Error('Signer required for staking');
    }
    
    const contract = this.getContract(true);
    const amountWei = ethers.parseEther(amount);
    
    return await contract.stake(amountWei, lockPeriodId);
  }

  async unstake(positionId: number): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) {
      throw new Error('Signer required for unstaking');
    }
    
    const contract = this.getContract(true);
    return await contract.unstake(positionId);
  }

  async claimRewards(positionId: number): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) {
      throw new Error('Signer required for claiming rewards');
    }
    
    const contract = this.getContract(true);
    return await contract.claimRewards(positionId);
  }

  async emergencyWithdraw(positionId: number): Promise<ethers.ContractTransactionResponse> {
    if (!this.signer) {
      throw new Error('Signer required for emergency withdraw');
    }
    
    const contract = this.getContract(true);
    return await contract.emergencyWithdraw(positionId);
  }

  async calculateAPY(lockPeriodId: number): Promise<number> {
    const config = await this.getLockPeriodConfig(lockPeriodId);
    // APY in percentage (baseAPY is in basis points, so divide by 100)
    return config.baseAPY / 100;
  }

  async estimateRewards(amount: string, lockPeriodId: number, days: number): Promise<string> {
    const config = await this.getLockPeriodConfig(lockPeriodId);
    const amountNum = parseFloat(amount);
    const apy = config.baseAPY / 10000; // Convert basis points to decimal
    const multiplier = config.multiplier / 100; // Convert to decimal
    
    // Calculate rewards: (amount * APY * days / 365) * multiplier
    const baseRewards = (amountNum * apy * days) / 365;
    const totalRewards = baseRewards * multiplier;
    
    return totalRewards.toFixed(6);
  }
}

export const stakingContractService = new StakingContractService();
