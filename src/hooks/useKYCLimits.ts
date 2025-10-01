import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface KYCLimits {
  currentLevel: number;
  dailyLimit: number;
  perTransactionLimit: number;
  status: string;
  canUpgrade: boolean;
}

export const useKYCLimits = () => {
  const [limits, setLimits] = useState<KYCLimits | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchLimits = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase.functions.invoke('kyc-verification', {
        body: { action: 'get_limits' }
      });

      if (error) throw error;
      if (data.success) {
        setLimits(data.limits);
      }
    } catch (error) {
      console.error('Error fetching KYC limits:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLimits();
  }, []);

  const checkTransactionLimit = (amount: number): { allowed: boolean; reason?: string } => {
    if (!limits) {
      return { allowed: false, reason: 'Unable to verify limits' };
    }

    // Unlimited
    if (limits.perTransactionLimit === -1) {
      return { allowed: true };
    }

    // Check per transaction limit
    if (amount > limits.perTransactionLimit) {
      return {
        allowed: false,
        reason: `Transaction amount exceeds your limit of $${limits.perTransactionLimit.toLocaleString()}. ${
          limits.canUpgrade ? 'Complete KYC verification to increase limits.' : ''
        }`
      };
    }

    return { allowed: true };
  };

  const refreshLimits = () => {
    fetchLimits();
  };

  return {
    limits,
    isLoading,
    checkTransactionLimit,
    refreshLimits
  };
};
