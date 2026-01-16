/**
 * Pool Creator Service
 * 
 * Responsible for creating liquidity pools on the WhAiLe DEX
 * and adding initial liquidity via the WhaileRouter.
 */

import { ethers } from 'ethers';
import { CONTRACT_ADDRESSES, getContractAddresses } from '@/config/contractAddresses';

const FACTORY_ABI = [
  'function createPair(address tokenA, address tokenB) external returns (address pair)',
  'function getPair(address tokenA, address tokenB) external view returns (address pair)',
  'function allPairsLength() external view returns (uint)'
];

const ROUTER_ABI = [
  'function addLiquidity(address tokenA, address tokenB, uint amountADesired, uint amountBDesired, uint amountAMin, uint amountBMin, address to, uint deadline) external returns (uint amountA, uint amountB, uint liquidity)',
  'function addLiquidityETH(address token, uint amountTokenDesired, uint amountTokenMin, uint amountETHMin, address to, uint deadline) external payable returns (uint amountToken, uint amountETH, uint liquidity)'
];

const ERC20_ABI = [
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function allowance(address owner, address spender) external view returns (uint256)',
  'function balanceOf(address owner) external view returns (uint256)'
];

const PAIR_ABI = [
  'function getReserves() external view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)',
  'function token0() external view returns (address)',
  'function token1() external view returns (address)',
  'function totalSupply() external view returns (uint256)'
];

export interface PoolCreationResult {
  success: boolean;
  poolAddress?: string;
  alreadyExists?: boolean;
  txHash?: string;
  error?: string;
}

export interface LiquidityAddResult {
  success: boolean;
  amountA?: string;
  amountB?: string;
  liquidity?: string;
  txHash?: string;
  error?: string;
}

export interface PoolInfo {
  exists: boolean;
  address: string | null;
  reserves: {
    weth: string;
    whai: string;
  } | null;
  totalSupply: string | null;
}

/**
 * Check if WETH/WHAI pool exists and get its info
 */
export async function getWETHWHAIPoolInfo(
  provider: ethers.Provider,
  chainId: number = 11155111
): Promise<PoolInfo> {
  const contracts = getContractAddresses(chainId);
  if (!contracts?.WhaileFactory) {
    return { exists: false, address: null, reserves: null, totalSupply: null };
  }

  try {
    const factory = new ethers.Contract(contracts.WhaileFactory, FACTORY_ABI, provider);
    const pairAddress = await factory.getPair(contracts.WETH, contracts.WhaileToken);
    
    if (pairAddress === ethers.ZeroAddress) {
      return { exists: false, address: null, reserves: null, totalSupply: null };
    }

    // Get reserves
    const pair = new ethers.Contract(pairAddress, PAIR_ABI, provider);
    const [reserve0, reserve1] = await pair.getReserves();
    const token0 = await pair.token0();
    const totalSupply = await pair.totalSupply();

    // Determine which reserve is WETH and which is WHAI
    const isToken0WETH = token0.toLowerCase() === contracts.WETH.toLowerCase();
    
    return {
      exists: true,
      address: pairAddress,
      reserves: {
        weth: ethers.formatEther(isToken0WETH ? reserve0 : reserve1),
        whai: ethers.formatEther(isToken0WETH ? reserve1 : reserve0)
      },
      totalSupply: ethers.formatEther(totalSupply)
    };
  } catch (error) {
    console.error('Error getting pool info:', error);
    return { exists: false, address: null, reserves: null, totalSupply: null };
  }
}

/**
 * Create WETH/WHAI pool on the WhaileFactory
 */
export async function createWETHWHAIPool(
  signer: ethers.Signer,
  chainId: number = 11155111
): Promise<PoolCreationResult> {
  const contracts = getContractAddresses(chainId);
  if (!contracts) {
    return { success: false, error: 'Network not supported' };
  }

  try {
    const factory = new ethers.Contract(contracts.WhaileFactory, FACTORY_ABI, signer);
    
    // Check if pool already exists
    const existingPair = await factory.getPair(contracts.WETH, contracts.WhaileToken);
    if (existingPair !== ethers.ZeroAddress) {
      console.log('🏊 [POOL] Pool already exists:', existingPair);
      return { success: true, poolAddress: existingPair, alreadyExists: true };
    }

    // Create pool
    console.log('🏊 [POOL] Creating WETH/WHAI pool...');
    const tx = await factory.createPair(contracts.WETH, contracts.WhaileToken);
    console.log('🏊 [POOL] Transaction sent:', tx.hash);
    
    const receipt = await tx.wait();
    console.log('🏊 [POOL] Transaction confirmed');
    
    // Get new pair address
    const newPairAddress = await factory.getPair(contracts.WETH, contracts.WhaileToken);
    
    return { 
      success: true, 
      poolAddress: newPairAddress,
      txHash: receipt.hash 
    };
  } catch (error: any) {
    console.error('Error creating pool:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to create pool' 
    };
  }
}

/**
 * Add liquidity to WETH/WHAI pool using ETH + WHAI
 * This uses addLiquidityETH which automatically wraps ETH to WETH
 */
export async function addLiquidityETHWHAI(
  signer: ethers.Signer,
  ethAmount: string,
  whaiAmount: string,
  chainId: number = 11155111
): Promise<LiquidityAddResult> {
  const contracts = getContractAddresses(chainId);
  if (!contracts) {
    return { success: false, error: 'Network not supported' };
  }

  try {
    const router = new ethers.Contract(contracts.WhaileRouter, ROUTER_ABI, signer);
    const whaiToken = new ethers.Contract(contracts.WhaileToken, ERC20_ABI, signer);
    
    const ethAmountWei = ethers.parseEther(ethAmount);
    const whaiAmountWei = ethers.parseEther(whaiAmount);
    const deadline = Math.floor(Date.now() / 1000) + 60 * 20; // 20 minutes
    const userAddress = await signer.getAddress();

    // 1. Check WHAI balance
    const whaiBalance = await whaiToken.balanceOf(userAddress);
    if (whaiBalance < whaiAmountWei) {
      return { 
        success: false, 
        error: `Saldo WHAI insuficiente. Você tem ${ethers.formatEther(whaiBalance)} WHAI` 
      };
    }

    // 2. Approve WHAI for Router
    console.log('🔐 [LIQUIDITY] Approving WHAI...');
    const currentAllowance = await whaiToken.allowance(userAddress, contracts.WhaileRouter);
    if (currentAllowance < whaiAmountWei) {
      const approveTx = await whaiToken.approve(contracts.WhaileRouter, ethers.MaxUint256);
      await approveTx.wait();
      console.log('✅ [LIQUIDITY] WHAI approved');
    }

    // 3. Add liquidity with ETH
    console.log('💧 [LIQUIDITY] Adding liquidity...');
    const tx = await router.addLiquidityETH(
      contracts.WhaileToken,
      whaiAmountWei,
      0, // amountTokenMin (accept any slippage for initial liquidity)
      0, // amountETHMin
      userAddress,
      deadline,
      { value: ethAmountWei }
    );
    
    console.log('💧 [LIQUIDITY] Transaction sent:', tx.hash);
    const receipt = await tx.wait();
    console.log('✅ [LIQUIDITY] Liquidity added successfully');

    return {
      success: true,
      amountA: ethAmount,
      amountB: whaiAmount,
      txHash: receipt.hash
    };
  } catch (error: any) {
    console.error('Error adding liquidity:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to add liquidity' 
    };
  }
}

/**
 * Get total number of pairs on the factory
 */
export async function getTotalPairs(
  provider: ethers.Provider,
  chainId: number = 11155111
): Promise<number> {
  const contracts = getContractAddresses(chainId);
  if (!contracts?.WhaileFactory) return 0;

  try {
    const factory = new ethers.Contract(contracts.WhaileFactory, FACTORY_ABI, provider);
    const count = await factory.allPairsLength();
    return Number(count);
  } catch (error) {
    console.error('Error getting pairs count:', error);
    return 0;
  }
}
