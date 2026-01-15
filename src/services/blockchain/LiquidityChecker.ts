/**
 * SERVICE: LiquidityChecker
 * 
 * Verifica liquidez em pools antes de executar swaps.
 * 
 * REGRAS IMUTÁVEIS (CADEADO):
 * 1. Swap NÃO pode ser executado se não houver liquidez
 * 2. Verificar reservas antes de qualquer operação
 * 3. Mostrar erro claro se liquidez insuficiente
 */

import { ethers } from 'ethers';
import { CONTRACT_ADDRESSES } from '@/config/contractAddresses';
import { hasTestPool, getPoolForTokens } from '@/config/testTokens';

// Factory ABI para buscar pares
const FACTORY_ABI = [
  'function getPair(address tokenA, address tokenB) external view returns (address)',
  'function allPairsLength() external view returns (uint256)'
];

// Pair ABI para buscar reservas
const PAIR_ABI = [
  'function getReserves() external view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)',
  'function token0() external view returns (address)',
  'function token1() external view returns (address)',
  'function totalSupply() external view returns (uint256)'
];

export interface LiquidityInfo {
  exists: boolean;
  pairAddress?: string;
  reserve0?: string;
  reserve1?: string;
  hasLiquidity: boolean;
  token0?: string;
  token1?: string;
  error?: string;
}

export interface SwapPossibility {
  canSwap: boolean;
  reason?: string;
  suggestedAction?: string;
  liquidityInfo?: LiquidityInfo;
}

class LiquidityChecker {
  private provider: ethers.Provider | null = null;
  private factoryContract: ethers.Contract | null = null;
  private currentChainId: number | null = null;

  /**
   * Inicializa o checker com provider
   */
  initialize(provider: ethers.Provider, chainId: number): void {
    this.provider = provider;
    this.currentChainId = chainId;

    const contracts = CONTRACT_ADDRESSES[chainId];
    if (contracts?.WhaileFactory) {
      this.factoryContract = new ethers.Contract(
        contracts.WhaileFactory,
        FACTORY_ABI,
        provider
      );
      console.log(`✅ [LIQUIDITY] Initialized for chain ${chainId}`);
    } else {
      console.warn(`⚠️ [LIQUIDITY] No factory for chain ${chainId}`);
    }
  }

  /**
   * Verifica se existe liquidez para um par de tokens
   */
  async checkLiquidity(
    tokenAAddress: string,
    tokenBAddress: string
  ): Promise<LiquidityInfo> {
    if (!this.factoryContract || !this.provider) {
      return {
        exists: false,
        hasLiquidity: false,
        error: 'Service not initialized'
      };
    }

    try {
      // Buscar endereço do par
      const pairAddress = await this.factoryContract.getPair(tokenAAddress, tokenBAddress);
      
      if (pairAddress === ethers.ZeroAddress) {
        console.log(`⚠️ [LIQUIDITY] No pair exists for ${tokenAAddress}/${tokenBAddress}`);
        return {
          exists: false,
          hasLiquidity: false,
          error: 'Pool não existe para este par de tokens'
        };
      }

      // Buscar reservas do par
      const pairContract = new ethers.Contract(pairAddress, PAIR_ABI, this.provider);
      const [reserve0, reserve1] = await pairContract.getReserves();
      const token0 = await pairContract.token0();
      const token1 = await pairContract.token1();

      const reserve0Formatted = ethers.formatEther(reserve0);
      const reserve1Formatted = ethers.formatEther(reserve1);
      
      const hasLiquidity = reserve0 > 0n && reserve1 > 0n;

      console.log(`✅ [LIQUIDITY] Pair ${pairAddress}:`, {
        reserve0: reserve0Formatted,
        reserve1: reserve1Formatted,
        hasLiquidity
      });

      return {
        exists: true,
        pairAddress,
        reserve0: reserve0Formatted,
        reserve1: reserve1Formatted,
        hasLiquidity,
        token0,
        token1
      };
    } catch (error: any) {
      console.error('❌ [LIQUIDITY] Check failed:', error);
      return {
        exists: false,
        hasLiquidity: false,
        error: error.message || 'Failed to check liquidity'
      };
    }
  }

  /**
   * Verifica se um swap é possível (com base em liquidez)
   */
  async canSwap(
    tokenInAddress: string,
    tokenOutAddress: string,
    amountIn: string
  ): Promise<SwapPossibility> {
    const liquidityInfo = await this.checkLiquidity(tokenInAddress, tokenOutAddress);

    if (!liquidityInfo.exists) {
      return {
        canSwap: false,
        reason: 'Pool não existe para este par de tokens',
        suggestedAction: 'Adicione liquidez ao pool ou escolha outro par',
        liquidityInfo
      };
    }

    if (!liquidityInfo.hasLiquidity) {
      return {
        canSwap: false,
        reason: 'Pool existe mas não tem liquidez',
        suggestedAction: 'Adicione liquidez ao pool para habilitar swaps',
        liquidityInfo
      };
    }

    // Verificar se a quantidade é muito grande para a liquidez disponível
    const amountInWei = ethers.parseEther(amountIn);
    const reserve0 = ethers.parseEther(liquidityInfo.reserve0 || '0');
    const reserve1 = ethers.parseEther(liquidityInfo.reserve1 || '0');

    // Regra: amount não pode ser maior que 10% da reserva (impacto alto)
    const maxImpactThreshold = reserve0 / 10n;
    
    if (amountInWei > maxImpactThreshold) {
      return {
        canSwap: true,
        reason: 'Impacto de preço alto - considere reduzir o valor',
        suggestedAction: 'Reduza a quantidade para menor impacto',
        liquidityInfo
      };
    }

    return {
      canSwap: true,
      liquidityInfo
    };
  }

  /**
   * Verifica se um par de símbolos tem pool de teste conhecida
   */
  hasKnownTestPool(tokenSymbol0: string, tokenSymbol1: string): boolean {
    return hasTestPool(tokenSymbol0, tokenSymbol1);
  }

  /**
   * Obtém informações de pool de teste
   */
  getTestPoolInfo(tokenSymbol0: string, tokenSymbol1: string) {
    return getPoolForTokens(tokenSymbol0, tokenSymbol1);
  }

  /**
   * Lista todos os pares disponíveis na factory
   */
  async getAllPairsCount(): Promise<number> {
    if (!this.factoryContract) {
      return 0;
    }

    try {
      const count = await this.factoryContract.allPairsLength();
      return Number(count);
    } catch (error) {
      console.error('❌ [LIQUIDITY] Failed to get pairs count:', error);
      return 0;
    }
  }
}

// Singleton export
export const liquidityChecker = new LiquidityChecker();
