import { ethers } from 'ethers';

export interface SecurityCheck {
  isValid: boolean;
  risk: 'low' | 'medium' | 'high';
  warnings: string[];
  recommendations: string[];
}

export interface TransactionSecurity {
  slippageProtection: boolean;
  mevProtection: boolean;
  gasOptimization: boolean;
  frontrunProtection: boolean;
}

export class SecurityService {
  private readonly MAX_SLIPPAGE = 5; // 5%
  private readonly MIN_GAS_PRICE = 1; // 1 gwei
  private readonly MAX_GAS_PRICE = 500; // 500 gwei

  async validateTransaction(
    to: string,
    data: string,
    value: string,
    gasPrice: string
  ): Promise<SecurityCheck> {
    const warnings: string[] = [];
    const recommendations: string[] = [];
    let risk: 'low' | 'medium' | 'high' = 'low';

    try {
      // Check gas price
      const gasPriceGwei = parseFloat(ethers.formatUnits(gasPrice, 'gwei'));
      
      if (gasPriceGwei < this.MIN_GAS_PRICE) {
        warnings.push('Gas price muito baixo - transação pode falhar');
        risk = 'medium';
      }
      
      if (gasPriceGwei > this.MAX_GAS_PRICE) {
        warnings.push('Gas price muito alto - possível ataque MEV');
        risk = 'high';
        recommendations.push('Considere reduzir o gas price ou usar proteção MEV');
      }

      // Check contract address
      if (to && !ethers.isAddress(to)) {
        warnings.push('Endereço de destino inválido');
        risk = 'high';
      }

      // Check value
      if (value && value !== '0') {
        const valueEth = parseFloat(ethers.formatEther(value));
        if (valueEth > 10) {
          warnings.push('Valor da transação é alto - verifique antes de prosseguir');
          risk = 'medium';
        }
      }

      // Basic data validation
      if (data && data.length > 10000) {
        warnings.push('Dados da transação são muito grandes');
        recommendations.push('Verifique se os dados da transação estão corretos');
      }

      return {
        isValid: risk !== 'high',
        risk,
        warnings,
        recommendations
      };
    } catch (error) {
      console.error('Error validating transaction:', error);
      return {
        isValid: false,
        risk: 'high',
        warnings: ['Erro ao validar transação'],
        recommendations: ['Tente novamente ou contate o suporte']
      };
    }
  }

  calculateOptimalSlippage(
    amountIn: string,
    amountOut: string,
    priceImpact: number
  ): number {
    // Base slippage + price impact + buffer
    const baseSlippage = 0.5; // 0.5%
    const buffer = 0.5; // 0.5% buffer
    
    return Math.min(
      baseSlippage + priceImpact + buffer,
      this.MAX_SLIPPAGE
    );
  }

  async detectMEVRisk(
    tokenIn: string,
    tokenOut: string,
    amountIn: string
  ): Promise<{
    risk: 'low' | 'medium' | 'high';
    recommendations: string[];
  }> {
    try {
      // Simulate MEV risk detection
      const amountValue = parseFloat(amountIn);
      let risk: 'low' | 'medium' | 'high' = 'low';
      const recommendations: string[] = [];

      if (amountValue > 100000) {
        risk = 'high';
        recommendations.push('Use private mempool para grandes transações');
        recommendations.push('Considere dividir a transação em partes menores');
      } else if (amountValue > 10000) {
        risk = 'medium';
        recommendations.push('Use slippage protection');
      }

      return { risk, recommendations };
    } catch (error) {
      console.error('Error detecting MEV risk:', error);
      return {
        risk: 'medium',
        recommendations: ['Erro ao detectar risco MEV - proceda com cautela']
      };
    }
  }

  async optimizeGasPrice(chainKey: string): Promise<{
    slow: string;
    standard: string;
    fast: string;
    recommended: string;
  }> {
    try {
      // In production, fetch real gas prices from networks
      const baseGas = 20; // 20 gwei base
      
      return {
        slow: ethers.parseUnits((baseGas * 0.8).toString(), 'gwei').toString(),
        standard: ethers.parseUnits(baseGas.toString(), 'gwei').toString(),
        fast: ethers.parseUnits((baseGas * 1.3).toString(), 'gwei').toString(),
        recommended: ethers.parseUnits((baseGas * 1.1).toString(), 'gwei').toString()
      };
    } catch (error) {
      console.error('Error optimizing gas price:', error);
      throw error;
    }
  }

  async verifyContractSafety(contractAddress: string): Promise<SecurityCheck> {
    try {
      // In production, check against known malicious contracts
      // and verify contract source code
      
      const warnings: string[] = [];
      const recommendations: string[] = [];
      
      // Simulate contract verification
      const isKnownContract = this.isKnownSafeContract(contractAddress);
      
      if (!isKnownContract) {
        warnings.push('Contrato não verificado');
        recommendations.push('Verifique o código fonte do contrato');
      }

      return {
        isValid: isKnownContract,
        risk: isKnownContract ? 'low' : 'medium',
        warnings,
        recommendations
      };
    } catch (error) {
      console.error('Error verifying contract:', error);
      return {
        isValid: false,
        risk: 'high',
        warnings: ['Erro ao verificar contrato'],
        recommendations: ['Não prossiga com esta transação']
      };
    }
  }

  private isKnownSafeContract(address: string): boolean {
    // List of known safe contract addresses
    const safeContracts = [
      '0x7a250d5630b4cf539739df2c5dacb4c659f2488d', // Uniswap V2 Router
      '0xe592427a0aece92de3edee1f18e0157c05861564', // Uniswap V3 Router
      '0x1111111254fb6c44bac0bed2854e76f90643097d', // 1inch Router
    ];

    return safeContracts.includes(address.toLowerCase());
  }

  getTransactionSecuritySettings(): TransactionSecurity {
    return {
      slippageProtection: true,
      mevProtection: true,
      gasOptimization: true,
      frontrunProtection: true
    };
  }
}

export const securityService = new SecurityService();