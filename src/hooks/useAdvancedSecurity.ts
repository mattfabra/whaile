import { useState, useCallback } from 'react';
import { transactionSimulationService, SimulationResult } from '@/services/security/transactionSimulationService';
import { addressWhitelistService, WhitelistedAddress, BlacklistedAddress } from '@/services/security/addressWhitelistService';
import { useToast } from '@/hooks/use-toast';

export function useAdvancedSecurity() {
  const { toast } = useToast();
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);

  /**
   * Simulate transaction
   */
  const simulateTransaction = useCallback(async (
    from: string,
    to: string,
    data: string,
    value?: string,
    chainId?: number
  ) => {
    setIsSimulating(true);
    try {
      const result = await transactionSimulationService.simulateTransaction(
        from,
        to,
        data,
        value,
        chainId
      );
      setSimulationResult(result);
      
      if (result.recommendation === 'danger') {
        toast({
          title: 'High Risk Transaction',
          description: 'This transaction has been flagged as high risk',
          variant: 'destructive'
        });
      }
      
      return result;
    } catch (error) {
      toast({
        title: 'Simulation Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive'
      });
      return null;
    } finally {
      setIsSimulating(false);
    }
  }, [toast]);

  /**
   * Whitelist management
   */
  const addToWhitelist = useCallback((address: string, name: string, note?: string) => {
    try {
      addressWhitelistService.addToWhitelist(address, name, note);
      toast({
        title: 'Address Whitelisted',
        description: `${name} added to whitelist`
      });
      return true;
    } catch (error) {
      toast({
        title: 'Whitelist Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive'
      });
      return false;
    }
  }, [toast]);

  const removeFromWhitelist = useCallback((address: string) => {
    addressWhitelistService.removeFromWhitelist(address);
    toast({
      title: 'Address Removed',
      description: 'Address removed from whitelist'
    });
  }, [toast]);

  const getWhitelist = useCallback((): WhitelistedAddress[] => {
    return addressWhitelistService.getAllWhitelisted();
  }, []);

  /**
   * Blacklist management
   */
  const addToBlacklist = useCallback((address: string, reason: string) => {
    addressWhitelistService.addToBlacklist(address, reason, 'user');
    toast({
      title: 'Address Blacklisted',
      description: 'Address added to blacklist',
      variant: 'destructive'
    });
  }, [toast]);

  const removeFromBlacklist = useCallback((address: string) => {
    addressWhitelistService.removeFromBlacklist(address);
    toast({
      title: 'Address Removed',
      description: 'Address removed from blacklist'
    });
  }, [toast]);

  const getBlacklist = useCallback((): BlacklistedAddress[] => {
    return addressWhitelistService.getAllBlacklisted();
  }, []);

  /**
   * Validate address before transaction
   */
  const validateAddress = useCallback((address: string) => {
    const result = addressWhitelistService.validateAddress(address);
    
    if (result.blocked) {
      toast({
        title: 'Blocked Address',
        description: result.warning,
        variant: 'destructive'
      });
    } else if (result.warning) {
      toast({
        title: 'Unknown Address',
        description: result.warning,
        variant: 'default'
      });
    }
    
    return result;
  }, [toast]);

  /**
   * Calculate security score
   */
  const calculateSecurityScore = useCallback((address: string): number => {
    let score = 50; // Base score
    
    // Whitelist bonus
    if (addressWhitelistService.isWhitelisted(address)) {
      score += 30;
    }
    
    // Blacklist penalty
    if (addressWhitelistService.isBlacklisted(address).blacklisted) {
      score = 0;
    }
    
    return Math.max(0, Math.min(100, score));
  }, []);

  return {
    // Simulation
    simulateTransaction,
    isSimulating,
    simulationResult,
    
    // Whitelist
    addToWhitelist,
    removeFromWhitelist,
    getWhitelist,
    
    // Blacklist
    addToBlacklist,
    removeFromBlacklist,
    getBlacklist,
    
    // Validation
    validateAddress,
    calculateSecurityScore
  };
}
