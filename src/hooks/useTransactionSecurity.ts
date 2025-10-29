import { useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface SecurityCheck {
  passed: boolean;
  risk: 'low' | 'medium' | 'high' | 'critical';
  warnings: string[];
  blockReasons?: string[];
}

export interface TransactionSecurityParams {
  type: 'swap' | 'stake' | 'unstake' | 'liquidity' | 'governance' | 'transfer';
  tokenIn?: string;
  tokenOut?: string;
  amountIn: number;
  amountOut?: number;
  contractAddress?: string;
  slippage?: number;
  gasPrice?: string;
}

export const useTransactionSecurity = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isChecking, setIsChecking] = useState(false);
  const [lastCheck, setLastCheck] = useState<SecurityCheck | null>(null);

  const checkTransaction = useCallback(async (
    params: TransactionSecurityParams
  ): Promise<SecurityCheck> => {
    setIsChecking(true);
    
    try {
      const warnings: string[] = [];
      const blockReasons: string[] = [];
      let risk: 'low' | 'medium' | 'high' | 'critical' = 'low';

      // Check 1: Amount validation
      if (params.amountIn <= 0) {
        blockReasons.push('Invalid transaction amount');
        risk = 'critical';
      }

      // Check 2: Large transaction detection
      if (params.amountIn > 100000) {
        warnings.push('Large transaction detected - consider splitting');
        risk = risk === 'low' ? 'medium' : risk;
      }

      // Check 3: Slippage validation
      if (params.slippage && params.slippage > 5) {
        warnings.push(`High slippage tolerance (${params.slippage}%) - you may lose funds`);
        risk = risk === 'low' ? 'high' : risk;
      }

      // Check 4: Price impact (for swaps)
      if (params.type === 'swap' && params.amountOut) {
        const priceImpact = ((params.amountIn - params.amountOut) / params.amountIn) * 100;
        if (priceImpact > 10) {
          warnings.push(`Very high price impact (${priceImpact.toFixed(2)}%)`);
          risk = 'high';
        } else if (priceImpact > 5) {
          warnings.push(`High price impact (${priceImpact.toFixed(2)}%)`);
          risk = risk === 'low' ? 'medium' : risk;
        }
      }

      // Check 5: Rate limiting
      if (user) {
        const rateLimitCheck = await checkRateLimit(user.id, params.type);
        if (!rateLimitCheck.allowed) {
          blockReasons.push(rateLimitCheck.reason || 'Rate limit exceeded');
          risk = 'critical';
        }
      }

      // Check 6: Contract safety (if contract address provided)
      if (params.contractAddress) {
        const contractCheck = await verifyContract(params.contractAddress);
        if (!contractCheck.safe) {
          blockReasons.push('Unknown or potentially unsafe contract');
          risk = 'critical';
        }
      }

      // Check 7: Suspicious pattern detection
      if (params.type === 'swap' && params.amountOut) {
        const slippageActual = ((params.amountIn - params.amountOut) / params.amountIn) * 100;
        if (slippageActual > (params.slippage || 1) * 2) {
          warnings.push('Actual slippage significantly higher than expected');
          risk = 'high';
        }
      }

      const result: SecurityCheck = {
        passed: blockReasons.length === 0,
        risk,
        warnings,
        blockReasons
      };

      setLastCheck(result);

      // Show toast for high/critical risk
      if (risk === 'high' || risk === 'critical') {
        toast({
          title: risk === 'critical' ? '⛔ Transaction Blocked' : '⚠️ High Risk Transaction',
          description: blockReasons.length > 0 
            ? blockReasons.join(', ')
            : warnings.join(', '),
          variant: 'destructive',
        });
      }

      return result;
    } catch (error) {
      console.error('Security check error:', error);
      return {
        passed: false,
        risk: 'critical',
        warnings: [],
        blockReasons: ['Security check failed - please try again']
      };
    } finally {
      setIsChecking(false);
    }
  }, [user, toast]);

  return {
    checkTransaction,
    isChecking,
    lastCheck
  };
};

// Helper functions
async function checkRateLimit(userId: string, action: string): Promise<{ allowed: boolean; reason?: string }> {
  // Mock implementation - in production, call edge function
  // This would check transactions in last hour from analytics table
  return { allowed: true };
}

async function verifyContract(address: string): Promise<{ safe: boolean; reason?: string }> {
  // Known safe contracts (Whaile ecosystem)
  const safeContracts = [
    '0x1234567890123456789012345678901234567890', // WHAI Token
    '0x2234567890123456789012345678901234567890', // Staking
    '0x3234567890123456789012345678901234567890', // Governor
  ];

  const isSafe = safeContracts.includes(address.toLowerCase());
  
  return {
    safe: isSafe,
    reason: isSafe ? undefined : 'Contract not verified in Whaile ecosystem'
  };
}
