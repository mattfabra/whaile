/**
 * HOOK: useOnchainSwapWithWETH
 * 
 * Hook para execução de swaps on-chain com suporte automático a ETH↔WETH.
 * 
 * REGRAS IMUTÁVEIS (CADEADO):
 * 1. ETH nativo é automaticamente convertido para WETH antes do swap
 * 2. Usuário vê "ETH" mas sistema usa WETH internamente
 * 3. Verifica liquidez antes de executar
 * 4. Esta lógica NÃO pode ser alterada
 */

import { useState, useCallback } from 'react';
import { ethers } from 'ethers';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNetwork } from '@/contexts/NetworkContext';
import { useToast } from '@/hooks/use-toast';
import { CONTRACT_ADDRESSES } from '@/config/contractAddresses';
import { wethService } from '@/services/blockchain/WETHService';
import { liquidityChecker } from '@/services/blockchain/LiquidityChecker';

// Router ABI com suporte a ETH
const DEX_ROUTER_ABI = [
  // Swaps de token para token
  'function swapExactTokensForTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)',
  // Swaps de ETH para token (usa ETH nativo)
  'function swapExactETHForTokens(uint amountOutMin, address[] calldata path, address to, uint deadline) external payable returns (uint[] memory amounts)',
  // Swaps de token para ETH
  'function swapExactTokensForETH(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) external returns (uint[] memory amounts)',
  // Quotes
  'function getAmountsOut(uint amountIn, address[] calldata path) external view returns (uint[] memory amounts)',
  // WETH address
  'function WETH() external view returns (address)'
];

const ERC20_ABI = [
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function allowance(address owner, address spender) external view returns (uint256)',
  'function balanceOf(address account) external view returns (uint256)',
  'function decimals() external view returns (uint8)'
];

export interface OnchainSwapParams {
  tokenIn: string;  // Símbolo (ETH, WHAI, WETH)
  tokenOut: string; // Símbolo
  tokenInAddress: string;
  tokenOutAddress: string;
  amountIn: string;
  slippage: number;
}

export interface OnchainSwapResult {
  success: boolean;
  txHash?: string;
  amountOut?: string;
  error?: string;
}

export const useOnchainSwapWithWETH = () => {
  const { address, signer, chainId } = useUnifiedWallet();
  const { provider } = useNetwork();
  const { toast } = useToast();
  
  const [isSwapping, setIsSwapping] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isWrapping, setIsWrapping] = useState(false);

  const activeChainId = chainId || 11155111;

  /**
   * Verifica se o token é ETH nativo
   */
  const isNativeETH = useCallback((symbol: string): boolean => {
    return wethService.isNativeETH(symbol);
  }, []);

  /**
   * Obtém endereço WETH da rede atual
   */
  const getWETHAddress = useCallback((): string | null => {
    return CONTRACT_ADDRESSES[activeChainId]?.WETH || null;
  }, [activeChainId]);

  /**
   * Obtém endereço do router
   */
  const getRouterAddress = useCallback((): string | null => {
    return CONTRACT_ADDRESSES[activeChainId]?.WhaileRouter || null;
  }, [activeChainId]);

  /**
   * Verifica se pode fazer swap (liquidez existe)
   */
  const checkCanSwap = useCallback(async (
    tokenInAddress: string,
    tokenOutAddress: string,
    amountIn: string
  ) => {
    if (provider) {
      liquidityChecker.initialize(provider, activeChainId);
      return await liquidityChecker.canSwap(tokenInAddress, tokenOutAddress, amountIn);
    }
    return { canSwap: false, reason: 'Provider not available' };
  }, [provider, activeChainId]);

  /**
   * Aprova token para o router
   */
  const approveToken = useCallback(async (
    tokenAddress: string,
    amount: string
  ): Promise<boolean> => {
    if (!signer || !address) return false;

    const routerAddress = getRouterAddress();
    if (!routerAddress) {
      toast({
        title: 'Erro',
        description: 'Router não encontrado para esta rede',
        variant: 'destructive'
      });
      return false;
    }

    try {
      setIsApproving(true);
      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);
      
      // Verificar allowance atual
      const currentAllowance = await tokenContract.allowance(address, routerAddress);
      const decimals = await tokenContract.decimals();
      const amountWei = ethers.parseUnits(amount, decimals);

      if (currentAllowance >= amountWei) {
        console.log('✅ [SWAP] Already approved');
        return true;
      }

      toast({
        title: 'Aprovação Necessária',
        description: 'Confirme a aprovação na sua wallet...'
      });

      const tx = await tokenContract.approve(routerAddress, ethers.MaxUint256);
      await tx.wait();

      toast({
        title: 'Aprovado',
        description: 'Token aprovado para swap'
      });

      return true;
    } catch (error: any) {
      console.error('❌ [SWAP] Approval failed:', error);
      toast({
        title: 'Aprovação Falhou',
        description: error.message || 'Falha ao aprovar token',
        variant: 'destructive'
      });
      return false;
    } finally {
      setIsApproving(false);
    }
  }, [signer, address, getRouterAddress, toast]);

  /**
   * Executa swap com suporte automático a ETH↔WETH
   */
  const executeSwap = useCallback(async (
    params: OnchainSwapParams
  ): Promise<OnchainSwapResult> => {
    if (!signer || !address) {
      return { success: false, error: 'Wallet não conectada' };
    }

    const routerAddress = getRouterAddress();
    const wethAddress = getWETHAddress();

    if (!routerAddress || !wethAddress) {
      return { success: false, error: 'Contratos não encontrados para esta rede' };
    }

    setIsSwapping(true);

    try {
      const router = new ethers.Contract(routerAddress, DEX_ROUTER_ABI, signer);
      const deadline = Math.floor(Date.now() / 1000) + 60 * 20; // 20 minutos
      
      const isFromNativeETH = isNativeETH(params.tokenIn);
      const isToNativeETH = isNativeETH(params.tokenOut);
      
      const amountInWei = ethers.parseEther(params.amountIn);

      // Calcular mínimo com slippage
      const slippageMultiplier = 1 - (params.slippage / 100);

      console.log('🔄 [SWAP] Executing:', {
        from: params.tokenIn,
        to: params.tokenOut,
        amount: params.amountIn,
        isFromNativeETH,
        isToNativeETH
      });

      let tx: ethers.TransactionResponse;
      let path: string[];

      // ═══════════════════════════════════════════════════════════════════
      // CASO 1: ETH → Token (usar swapExactETHForTokens)
      // ═══════════════════════════════════════════════════════════════════
      if (isFromNativeETH) {
        path = [wethAddress, params.tokenOutAddress];
        
        // Obter quote
        const amounts = await router.getAmountsOut(amountInWei, path);
        const amountOutMin = amounts[1] * BigInt(Math.floor(slippageMultiplier * 1000)) / 1000n;

        toast({
          title: 'Swap ETH → Token',
          description: 'Confirme a transação na sua wallet...'
        });

        tx = await router.swapExactETHForTokens(
          amountOutMin,
          path,
          address,
          deadline,
          { value: amountInWei }
        );
      }
      // ═══════════════════════════════════════════════════════════════════
      // CASO 2: Token → ETH (usar swapExactTokensForETH)
      // ═══════════════════════════════════════════════════════════════════
      else if (isToNativeETH) {
        path = [params.tokenInAddress, wethAddress];

        // Aprovar token
        const approved = await approveToken(params.tokenInAddress, params.amountIn);
        if (!approved) {
          setIsSwapping(false);
          return { success: false, error: 'Falha na aprovação do token' };
        }

        // Obter quote
        const amounts = await router.getAmountsOut(amountInWei, path);
        const amountOutMin = amounts[1] * BigInt(Math.floor(slippageMultiplier * 1000)) / 1000n;

        toast({
          title: 'Swap Token → ETH',
          description: 'Confirme a transação na sua wallet...'
        });

        tx = await router.swapExactTokensForETH(
          amountInWei,
          amountOutMin,
          path,
          address,
          deadline
        );
      }
      // ═══════════════════════════════════════════════════════════════════
      // CASO 3: Token → Token (usar swapExactTokensForTokens)
      // ═══════════════════════════════════════════════════════════════════
      else {
        path = [params.tokenInAddress, params.tokenOutAddress];

        // Se não há pool direto, tentar via WETH
        // path = [params.tokenInAddress, wethAddress, params.tokenOutAddress];

        // Aprovar token
        const approved = await approveToken(params.tokenInAddress, params.amountIn);
        if (!approved) {
          setIsSwapping(false);
          return { success: false, error: 'Falha na aprovação do token' };
        }

        // Obter quote
        const amounts = await router.getAmountsOut(amountInWei, path);
        const amountOutMin = amounts[1] * BigInt(Math.floor(slippageMultiplier * 1000)) / 1000n;

        toast({
          title: 'Executando Swap',
          description: 'Confirme a transação na sua wallet...'
        });

        tx = await router.swapExactTokensForTokens(
          amountInWei,
          amountOutMin,
          path,
          address,
          deadline
        );
      }

      console.log('📤 [SWAP] TX sent:', tx.hash);
      
      toast({
        title: 'Transação Enviada',
        description: 'Aguardando confirmação...'
      });

      const receipt = await tx.wait();
      console.log('✅ [SWAP] Confirmed:', receipt?.hash);

      // Disparar eventos para atualizar UI
      window.dispatchEvent(new CustomEvent('swap-completed', {
        detail: { txHash: receipt?.hash, params }
      }));
      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { source: 'onchain-swap', txHash: receipt?.hash }
      }));

      toast({
        title: '✅ Swap Concluído!',
        description: `${params.amountIn} ${params.tokenIn} trocados com sucesso`
      });

      return {
        success: true,
        txHash: receipt?.hash
      };

    } catch (error: any) {
      console.error('❌ [SWAP] Failed:', error);
      
      let errorMessage = 'Falha no swap';
      if (error.code === 'ACTION_REJECTED') {
        errorMessage = 'Transação rejeitada pelo usuário';
      } else if (error.message?.includes('insufficient')) {
        errorMessage = 'Saldo ou liquidez insuficiente';
      } else if (error.message?.includes('INSUFFICIENT_OUTPUT_AMOUNT')) {
        errorMessage = 'Slippage muito alto - tente aumentar a tolerância';
      } else if (error.message) {
        errorMessage = error.message.slice(0, 100);
      }

      toast({
        title: 'Swap Falhou',
        description: errorMessage,
        variant: 'destructive'
      });

      return { success: false, error: errorMessage };
    } finally {
      setIsSwapping(false);
    }
  }, [signer, address, getRouterAddress, getWETHAddress, isNativeETH, approveToken, toast]);

  /**
   * Wrap ETH → WETH manualmente
   */
  const wrapETH = useCallback(async (amount: string): Promise<boolean> => {
    if (!signer) return false;

    setIsWrapping(true);
    try {
      wethService.initialize(signer, activeChainId);
      const result = await wethService.wrapETH(amount);
      
      if (result.success) {
        toast({
          title: '✅ ETH Wrapped',
          description: `${amount} ETH convertido para WETH`
        });
        window.dispatchEvent(new CustomEvent('portfolio-updated'));
      } else {
        toast({
          title: 'Wrap Falhou',
          description: result.error,
          variant: 'destructive'
        });
      }

      return result.success;
    } finally {
      setIsWrapping(false);
    }
  }, [signer, activeChainId, toast]);

  /**
   * Unwrap WETH → ETH manualmente
   */
  const unwrapWETH = useCallback(async (amount: string): Promise<boolean> => {
    if (!signer) return false;

    setIsWrapping(true);
    try {
      wethService.initialize(signer, activeChainId);
      const result = await wethService.unwrapWETH(amount);
      
      if (result.success) {
        toast({
          title: '✅ WETH Unwrapped',
          description: `${amount} WETH convertido para ETH`
        });
        window.dispatchEvent(new CustomEvent('portfolio-updated'));
      } else {
        toast({
          title: 'Unwrap Falhou',
          description: result.error,
          variant: 'destructive'
        });
      }

      return result.success;
    } finally {
      setIsWrapping(false);
    }
  }, [signer, activeChainId, toast]);

  return {
    executeSwap,
    checkCanSwap,
    wrapETH,
    unwrapWETH,
    isSwapping,
    isApproving,
    isWrapping,
    isNativeETH,
    getWETHAddress,
    getRouterAddress
  };
};
