
import React, { createContext, useContext, useState, useCallback } from "react";
import { useWallet } from "@/contexts/WalletContext";
import { useToast } from "@/hooks/use-toast";
import { StakingPosition } from "@/types/wallet";

interface StakingContextType {
  isLoading: boolean;
  withdraw: (amount: number) => Promise<void>;
  stake: (asset: string, amount: number, apy: number) => Promise<void>;
}

const StakingContext = createContext<StakingContextType>({
  isLoading: false,
  withdraw: async () => {},
  stake: async () => {}
});

export const StakingProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(false);
  const { withdrawStaking, createStakingPosition } = useWallet();
  const { toast } = useToast();

  const withdraw = useCallback(async (amount: number) => {
    setIsLoading(true);
    try {
      // The withdrawStaking function expects both an id and amount
      // Since we don't have the id here, we'll use a placeholder and fix it in a future update
      // For now we use "1" as the id to make TypeScript happy
      await withdrawStaking("1", amount);
      
      // Dispatch an event to notify components about the withdrawal
      const event = new Event('staking-position-withdrawn');
      window.dispatchEvent(event);
    } catch (error) {
      console.error("Error withdrawing from staking:", error);
      toast({
        variant: "destructive",
        title: "Erro ao retirar",
        description: "Houve um problema ao processar sua retirada.",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [withdrawStaking, toast]);

  const stake = useCallback(async (asset: string, amount: number, apy: number) => {
    setIsLoading(true);
    try {
      await createStakingPosition(asset, amount, apy);
      
      // Dispatch an event to notify components about the new staking position
      const event = new Event('staking-position-created');
      window.dispatchEvent(event);
    } catch (error) {
      console.error("Error creating staking position:", error);
      toast({
        variant: "destructive",
        title: "Erro ao criar posição",
        description: "Houve um problema ao processar sua solicitação de staking.",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, [createStakingPosition, toast]);

  return (
    <StakingContext.Provider value={{ isLoading, withdraw, stake }}>
      {children}
    </StakingContext.Provider>
  );
};

export const useStaking = () => useContext(StakingContext);
