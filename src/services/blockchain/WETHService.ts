/**
 * SERVICE: WETHService
 * 
 * Serviço para wrap/unwrap automático de ETH ↔ WETH.
 * 
 * REGRAS IMUTÁVEIS (CADEADO):
 * 1. ETH nativo NÃO pode ser usado diretamente em swap/staking/lending
 * 2. Usuário vê "ETH" mas sistema usa WETH internamente
 * 3. Fluxo: ETH → wrap → WETH → operação → unwrap (se aplicável)
 * 4. Esta lógica NÃO pode ser alterada em refatorações futuras
 */

import { ethers } from 'ethers';
import { CONTRACT_ADDRESSES } from '@/config/contractAddresses';

// WETH ABI (deposit = wrap, withdraw = unwrap)
const WETH_ABI = [
  'function deposit() external payable',
  'function withdraw(uint256 amount) external',
  'function balanceOf(address account) external view returns (uint256)',
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function allowance(address owner, address spender) external view returns (uint256)',
  'function transfer(address to, uint256 amount) external returns (bool)',
  'function decimals() external view returns (uint8)',
  'function symbol() external view returns (string)'
];

export interface WrapResult {
  success: boolean;
  txHash?: string;
  wethAmount?: string;
  error?: string;
}

export interface UnwrapResult {
  success: boolean;
  txHash?: string;
  ethAmount?: string;
  error?: string;
}

class WETHService {
  private wethContract: ethers.Contract | null = null;
  private currentChainId: number | null = null;

  /**
   * Inicializa o serviço com o signer atual
   */
  initialize(signer: ethers.Signer, chainId: number): void {
    const contracts = CONTRACT_ADDRESSES[chainId];
    
    if (!contracts?.WETH) {
      console.error(`❌ [WETH] No WETH address for chain ${chainId}`);
      return;
    }

    this.wethContract = new ethers.Contract(contracts.WETH, WETH_ABI, signer);
    this.currentChainId = chainId;
    console.log(`✅ [WETH] Initialized for chain ${chainId}: ${contracts.WETH}`);
  }

  /**
   * Obtém o endereço WETH para a rede atual
   */
  getWETHAddress(chainId: number): string | null {
    return CONTRACT_ADDRESSES[chainId]?.WETH || null;
  }

  /**
   * Verifica se o símbolo é ETH nativo
   */
  isNativeETH(symbol: string): boolean {
    const upperSymbol = symbol.toUpperCase();
    return upperSymbol === 'ETH' || upperSymbol === 'BNB' || upperSymbol === 'MATIC';
  }

  /**
   * Obtém o símbolo WETH correspondente para a rede
   */
  getWrappedSymbol(symbol: string, chainId: number): string {
    const upperSymbol = symbol.toUpperCase();
    
    // Mapeamento por rede
    if (chainId === 56 || chainId === 97) {
      // BSC
      return upperSymbol === 'BNB' ? 'WBNB' : upperSymbol;
    }
    
    if (chainId === 137 || chainId === 80001) {
      // Polygon
      return upperSymbol === 'MATIC' ? 'WMATIC' : upperSymbol;
    }
    
    // Ethereum e testnets
    return upperSymbol === 'ETH' ? 'WETH' : upperSymbol;
  }

  /**
   * WRAP: Converte ETH nativo para WETH
   * 
   * @param amount Quantidade de ETH para converter (em ether, não wei)
   * @returns Resultado da operação
   */
  async wrapETH(amount: string): Promise<WrapResult> {
    if (!this.wethContract) {
      return { success: false, error: 'WETH contract not initialized' };
    }

    try {
      console.log(`🔄 [WETH] Wrapping ${amount} ETH → WETH...`);
      
      const amountWei = ethers.parseEther(amount);
      
      // Chamar deposit() enviando ETH como value
      const tx = await this.wethContract.deposit({ value: amountWei });
      console.log(`📤 [WETH] Wrap TX sent: ${tx.hash}`);
      
      const receipt = await tx.wait();
      console.log(`✅ [WETH] Wrap confirmed: ${receipt.hash}`);
      
      return {
        success: true,
        txHash: receipt.hash,
        wethAmount: amount
      };
    } catch (error: any) {
      console.error('❌ [WETH] Wrap failed:', error);
      return {
        success: false,
        error: error.message || 'Failed to wrap ETH'
      };
    }
  }

  /**
   * UNWRAP: Converte WETH de volta para ETH nativo
   * 
   * @param amount Quantidade de WETH para converter (em ether, não wei)
   * @returns Resultado da operação
   */
  async unwrapWETH(amount: string): Promise<UnwrapResult> {
    if (!this.wethContract) {
      return { success: false, error: 'WETH contract not initialized' };
    }

    try {
      console.log(`🔄 [WETH] Unwrapping ${amount} WETH → ETH...`);
      
      const amountWei = ethers.parseEther(amount);
      
      // Chamar withdraw(amount)
      const tx = await this.wethContract.withdraw(amountWei);
      console.log(`📤 [WETH] Unwrap TX sent: ${tx.hash}`);
      
      const receipt = await tx.wait();
      console.log(`✅ [WETH] Unwrap confirmed: ${receipt.hash}`);
      
      return {
        success: true,
        txHash: receipt.hash,
        ethAmount: amount
      };
    } catch (error: any) {
      console.error('❌ [WETH] Unwrap failed:', error);
      return {
        success: false,
        error: error.message || 'Failed to unwrap WETH'
      };
    }
  }

  /**
   * Obtém o saldo de WETH do usuário
   */
  async getWETHBalance(address: string): Promise<string> {
    if (!this.wethContract) {
      return '0';
    }

    try {
      const balance = await this.wethContract.balanceOf(address);
      return ethers.formatEther(balance);
    } catch (error) {
      console.error('❌ [WETH] Failed to get balance:', error);
      return '0';
    }
  }

  /**
   * Aprova WETH para um spender (router, staking, etc)
   */
  async approveWETH(spender: string, amount: string): Promise<boolean> {
    if (!this.wethContract) {
      return false;
    }

    try {
      const amountWei = ethers.parseEther(amount);
      const tx = await this.wethContract.approve(spender, amountWei);
      await tx.wait();
      console.log(`✅ [WETH] Approved ${amount} WETH for ${spender}`);
      return true;
    } catch (error) {
      console.error('❌ [WETH] Approval failed:', error);
      return false;
    }
  }

  /**
   * Verifica se o contrato WETH está disponível na rede atual
   */
  isAvailable(chainId: number): boolean {
    return !!CONTRACT_ADDRESSES[chainId]?.WETH;
  }
}

// Singleton export
export const wethService = new WETHService();
