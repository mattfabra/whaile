import { ethers } from 'ethers';
import { getNetworkService } from '../wallet/networkService';

export interface SimulationResult {
  success: boolean;
  gasEstimate: string;
  stateChanges: StateChange[];
  warnings: SecurityWarning[];
  riskScore: number;
  recommendation: 'safe' | 'warning' | 'danger';
}

export interface StateChange {
  type: 'balance' | 'approval' | 'transfer' | 'contract';
  asset: string;
  from: string;
  to: string;
  amount?: string;
  description: string;
}

export interface SecurityWarning {
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  details?: string;
}

class TransactionSimulationService {
  private networkService = getNetworkService();

  /**
   * Simulate transaction before execution
   */
  async simulateTransaction(
    from: string,
    to: string,
    data: string,
    value: string = '0',
    chainId?: number
  ): Promise<SimulationResult> {
    const warnings: SecurityWarning[] = [];
    const stateChanges: StateChange[] = [];
    let riskScore = 0;

    try {
      const provider = chainId 
        ? this.networkService.getProviderSync(this.getNetworkKey(chainId))
        : this.networkService.getProviderSync();

      // Estimate gas
      const gasEstimate = await provider.estimateGas({
        from,
        to,
        data,
        value: ethers.parseEther(value)
      });

      // Check contract interaction
      const code = await provider.getCode(to);
      if (code !== '0x') {
        warnings.push({
          severity: 'medium',
          message: 'Interacting with smart contract',
          details: 'Contract interactions require careful review'
        });
        riskScore += 20;

        stateChanges.push({
          type: 'contract',
          asset: 'ETH',
          from,
          to,
          description: 'Smart contract interaction'
        });
      }

      // Check value transfer
      if (value !== '0') {
        const valueNum = parseFloat(value);
        if (valueNum > 1) {
          warnings.push({
            severity: 'high',
            message: 'Large value transfer',
            details: `Transferring ${value} ETH`
          });
          riskScore += 30;
        }

        stateChanges.push({
          type: 'transfer',
          asset: 'ETH',
          from,
          to,
          amount: value,
          description: `Transfer ${value} ETH`
        });
      }

      // Check for known malicious patterns
      const maliciousCheck = this.checkMaliciousPatterns(data, to);
      if (maliciousCheck) {
        warnings.push(maliciousCheck);
        riskScore += 50;
      }

      // Determine recommendation
      let recommendation: 'safe' | 'warning' | 'danger';
      if (riskScore < 30) {
        recommendation = 'safe';
      } else if (riskScore < 60) {
        recommendation = 'warning';
      } else {
        recommendation = 'danger';
      }

      return {
        success: true,
        gasEstimate: ethers.formatUnits(gasEstimate, 'gwei'),
        stateChanges,
        warnings,
        riskScore,
        recommendation
      };
    } catch (error) {
      return {
        success: false,
        gasEstimate: '0',
        stateChanges: [],
        warnings: [{
          severity: 'critical',
          message: 'Transaction simulation failed',
          details: error instanceof Error ? error.message : 'Unknown error'
        }],
        riskScore: 100,
        recommendation: 'danger'
      };
    }
  }

  /**
   * Check for known malicious patterns
   */
  private checkMaliciousPatterns(data: string, to: string): SecurityWarning | null {
    // Check for unlimited approvals
    if (data.includes('ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff')) {
      return {
        severity: 'critical',
        message: 'Unlimited token approval detected',
        details: 'This transaction requests unlimited access to your tokens'
      };
    }

    // Check for suspicious selectors
    const selector = data.slice(0, 10);
    const suspiciousSelectors = [
      '0xa9059cbb', // transfer
      '0x095ea7b3', // approve
      '0x23b872dd'  // transferFrom
    ];

    if (suspiciousSelectors.includes(selector)) {
      return {
        severity: 'medium',
        message: 'Token operation detected',
        details: 'Review token amounts and recipient carefully'
      };
    }

    return null;
  }

  private getNetworkKey(chainId: number): string {
    const map: Record<number, string> = {
      1: 'ethereum',
      56: 'bsc',
      137: 'polygon',
      42161: 'arbitrum',
      10: 'optimism',
      8453: 'base',
      11155111: 'sepolia',
      97: 'bscTestnet'
    };
    return map[chainId] || 'ethereum';
  }
}

export const transactionSimulationService = new TransactionSimulationService();
