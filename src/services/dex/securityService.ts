import { supabase } from '@/integrations/supabase/client';

export interface SecurityCheck {
  passed: boolean;
  risk: 'low' | 'medium' | 'high';
  warnings: string[];
  blockReasons: string[];
}

export interface TransactionRisk {
  riskScore: number;
  factors: string[];
  recommendation: 'allow' | 'warn' | 'block';
}

export class SecurityService {
  
  async validateTokens(tokenIn: string, tokenOut: string): Promise<SecurityCheck> {
    const warnings: string[] = [];
    const blockReasons: string[] = [];
    let risk: 'low' | 'medium' | 'high' = 'low';

    try {
      // Check if tokens are in our whitelist (for production we'll need this table)
      // For now, we'll use a hardcoded list of safe tokens
      const safTokens = ['USDT', 'ETH', 'BTC', 'BNB', 'USDC', 'ADA', 'SOL', 'DOT', 'LINK', 'UNI'];
      
      if (!safTokens.includes(tokenIn.toUpperCase())) {
        warnings.push(`${tokenIn} is not in verified token list`);
        risk = 'medium';
      }
      
      if (!safTokens.includes(tokenOut.toUpperCase())) {
        warnings.push(`${tokenOut} is not in verified token list`);
        risk = 'medium';
      }

      // Check for suspicious token combinations
      if (tokenIn === tokenOut) {
        blockReasons.push('Cannot swap token with itself');
      }

      return {
        passed: blockReasons.length === 0,
        risk,
        warnings,
        blockReasons
      };

    } catch (error) {
      console.error('Token validation error:', error);
      return {
        passed: false,
        risk: 'high',
        warnings: ['Token validation failed'],
        blockReasons: ['Security check failed']
      };
    }
  }

  async checkRateLimit(userId: string, action: string): Promise<boolean> {
    try {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      
      // Count transactions in the last hour
      const { data, error } = await supabase
        .from('transactions')
        .select('id')
        .eq('user_id', userId)
        .eq('transaction_type', action as any) // Cast to avoid type issues
        .gte('created_at', oneHourAgo.toISOString());

      if (error) {
        console.error('Rate limit check error:', error);
        return false; // Block on error for safety
      }

      // Allow max 20 swaps per hour
      const maxTransactions = action === 'swap' ? 20 : 10;
      return (data?.length || 0) < maxTransactions;

    } catch (error) {
      console.error('Rate limit check failed:', error);
      return false;
    }
  }

  async analyzeTransactionRisk(
    userId: string,
    tokenIn: string,
    tokenOut: string,
    amountIn: number,
    amountOut: number
  ): Promise<TransactionRisk> {
    const factors: string[] = [];
    let riskScore = 0;

    try {
      // Check transaction size
      if (amountIn > 10000) { // Large transaction in USD value
        factors.push('Large transaction amount');
        riskScore += 30;
      }

      // Check price impact
      const priceImpact = Math.abs(1 - (amountOut / amountIn)) * 100;
      if (priceImpact > 5) {
        factors.push(`High price impact: ${priceImpact.toFixed(2)}%`);
        riskScore += 40;
      }

      // Check user history
      const { data: userHistory } = await supabase
        .from('transactions')
        .select('id')
        .eq('user_id', userId)
        .eq('transaction_type', 'swap')
        .limit(1);

      if (!userHistory || userHistory.length === 0) {
        factors.push('New user - first transaction');
        riskScore += 20;
      }

      // Check for rapid transactions
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      const { data: recentTxs } = await supabase
        .from('transactions')
        .select('id')
        .eq('user_id', userId)
        .gte('created_at', fiveMinutesAgo.toISOString());

      if (recentTxs && recentTxs.length >= 3) {
        factors.push('Rapid transaction pattern detected');
        riskScore += 50;
      }

      // Determine recommendation
      let recommendation: 'allow' | 'warn' | 'block';
      if (riskScore >= 80) {
        recommendation = 'block';
      } else if (riskScore >= 40) {
        recommendation = 'warn';
      } else {
        recommendation = 'allow';
      }

      return {
        riskScore,
        factors,
        recommendation
      };

    } catch (error) {
      console.error('Risk analysis error:', error);
      return {
        riskScore: 100,
        factors: ['Risk analysis failed'],
        recommendation: 'block'
      };
    }
  }

  async logSecurityEvent(
    userId: string,
    eventType: string,
    details: any,
    riskLevel: 'low' | 'medium' | 'high'
  ): Promise<void> {
    try {
      await supabase
        .from('analytics')
        .insert({
          user_id: userId,
          event_name: `security_${eventType}`,
          event_data: {
            type: eventType,
            risk_level: riskLevel,
            details
          }
        });
    } catch (error) {
      console.error('Failed to log security event:', error);
    }
  }

  async validateSlippage(requestedSlippage: number, calculatedSlippage: number): Promise<SecurityCheck> {
    const warnings: string[] = [];
    const blockReasons: string[] = [];
    let risk: 'low' | 'medium' | 'high' = 'low';

    // Check if slippage is within reasonable bounds
    if (requestedSlippage > 5) {
      warnings.push(`High slippage tolerance: ${requestedSlippage}%`);
      risk = 'medium';
    }

    if (requestedSlippage > 10) {
      blockReasons.push(`Slippage tolerance too high: ${requestedSlippage}%`);
      risk = 'high';
    }

    // Check if actual slippage exceeds requested
    if (calculatedSlippage > requestedSlippage * 1.5) {
      blockReasons.push(`Actual slippage (${calculatedSlippage.toFixed(2)}%) exceeds safe threshold`);
      risk = 'high';
    }

    return {
      passed: blockReasons.length === 0,
      risk,
      warnings,
      blockReasons
    };
  }

  async checkMEVProtection(
    tokenIn: string,
    tokenOut: string,
    amountIn: number
  ): Promise<{ protected: boolean; recommendation: string }> {
    // Simple MEV protection logic
    // In production, this would integrate with Flashbots or similar
    
    if (amountIn > 1000) { // Large trades are more susceptible to MEV
      return {
        protected: false,
        recommendation: 'Consider splitting large trades into smaller amounts to avoid MEV attacks'
      };
    }

    return {
      protected: true,
      recommendation: 'Trade size is within safe MEV protection limits'
    };
  }
}

export const securityService = new SecurityService();