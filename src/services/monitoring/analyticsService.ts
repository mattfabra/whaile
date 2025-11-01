import { supabase } from '@/integrations/supabase/client';

interface AnalyticsEvent {
  event_name: string;
  event_data?: Record<string, any>;
  value?: number;
  currency?: string;
}

class AnalyticsService {
  private sessionId: string;
  private userId: string | null = null;

  constructor() {
    this.sessionId = this.generateSessionId();
    this.initializeUser();
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private async initializeUser() {
    const { data: { user } } = await supabase.auth.getUser();
    this.userId = user?.id || null;
  }

  async trackEvent(event: AnalyticsEvent) {
    try {
      if (!this.userId) {
        await this.initializeUser();
      }

      const { error } = await supabase
        .from('analytics')
        .insert({
          user_id: this.userId,
          event_name: event.event_name,
          event_data: event.event_data || {},
          value: event.value,
          currency: event.currency,
          session_id: this.sessionId,
          user_agent: navigator.userAgent
        });

      if (error) {
        console.error('[Analytics] Error tracking event:', error);
      }
    } catch (error) {
      console.error('[Analytics] Failed to track event:', error);
    }
  }

  // DEX specific events
  trackSwapInitiated(tokenIn: string, tokenOut: string, amountIn: number) {
    this.trackEvent({
      event_name: 'swap_initiated',
      event_data: {
        token_in: tokenIn,
        token_out: tokenOut,
        amount: amountIn
      },
      value: amountIn
    });
  }

  trackSwapCompleted(tokenIn: string, tokenOut: string, amountIn: number, amountOut: number, txHash: string) {
    this.trackEvent({
      event_name: 'swap_completed',
      event_data: {
        token_in: tokenIn,
        token_out: tokenOut,
        amount_in: amountIn,
        amount_out: amountOut,
        tx_hash: txHash
      },
      value: amountIn
    });
  }

  trackSwapFailed(tokenIn: string, tokenOut: string, amountIn: number, error: string) {
    this.trackEvent({
      event_name: 'swap_failed',
      event_data: {
        token_in: tokenIn,
        token_out: tokenOut,
        amount: amountIn,
        error_message: error
      }
    });
  }

  trackLiquidityAdded(poolId: string, token0: string, token1: string, amount0: number, amount1: number) {
    this.trackEvent({
      event_name: 'liquidity_added',
      event_data: {
        pool_id: poolId,
        token0,
        token1,
        amount0,
        amount1
      },
      value: amount0 + amount1
    });
  }

  trackLiquidityRemoved(poolId: string, lpAmount: number) {
    this.trackEvent({
      event_name: 'liquidity_removed',
      event_data: {
        pool_id: poolId,
        lp_amount: lpAmount
      },
      value: lpAmount
    });
  }

  trackFarmingStake(farmId: string, amount: number) {
    this.trackEvent({
      event_name: 'farming_stake',
      event_data: {
        farm_id: farmId,
        amount
      },
      value: amount
    });
  }

  trackFarmingUnstake(farmId: string, amount: number) {
    this.trackEvent({
      event_name: 'farming_unstake',
      event_data: {
        farm_id: farmId,
        amount
      },
      value: amount
    });
  }

  trackRewardsClaimed(farmId: string, amount: number) {
    this.trackEvent({
      event_name: 'rewards_claimed',
      event_data: {
        farm_id: farmId,
        amount
      },
      value: amount
    });
  }

  trackGovernanceVote(proposalId: string, support: boolean, votingPower: number) {
    this.trackEvent({
      event_name: 'governance_vote',
      event_data: {
        proposal_id: proposalId,
        support,
        voting_power: votingPower
      }
    });
  }

  trackProposalCreated(proposalId: string, title: string) {
    this.trackEvent({
      event_name: 'proposal_created',
      event_data: {
        proposal_id: proposalId,
        title
      }
    });
  }

  trackPageView(page: string) {
    this.trackEvent({
      event_name: 'page_view',
      event_data: {
        page,
        referrer: document.referrer
      }
    });
  }

  trackError(errorMessage: string, errorStack?: string, context?: string) {
    this.trackEvent({
      event_name: 'error_occurred',
      event_data: {
        error_message: errorMessage,
        error_stack: errorStack,
        context,
        url: window.location.href
      }
    });
  }

  trackPerformance(metric: string, value: number, context?: string) {
    this.trackEvent({
      event_name: 'performance_metric',
      event_data: {
        metric,
        context
      },
      value
    });
  }
}

export const analyticsService = new AnalyticsService();
