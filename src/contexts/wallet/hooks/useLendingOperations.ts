
import { useState } from "react";
import { LendingPosition } from "@/types/wallet";
import { initialLendingPositions } from "../initialState";
import { 
  createLendingPosition as createLendingPositionService,
  withdrawLendingPosition
} from "@/services/crypto/lending/lendingService";
import { useToast } from "@/hooks/use-toast";

export const useLendingOperations = () => {
  const [lendingPositions, setLendingPositions] = useState<LendingPosition[]>(initialLendingPositions);
  const { toast } = useToast();

  // Enhanced lending operations with detailed validation
  const createLendingPosition = async (asset: string, amount: number, apy: number): Promise<boolean> => {
    try {
      console.log("🏦 [LENDING] Starting lending operation:", { asset, amount, apy });
      
      // Create lending position
      const newPosition = createLendingPositionService(asset, amount, apy);
      console.log("✅ [LENDING] Position created successfully:", newPosition.id);
      
      // Update the positions list
      setLendingPositions(prev => {
        const updated = [newPosition, ...prev];
        console.log("📊 [LENDING] Updated positions count:", updated.length);
        return updated;
      });
      
      // Deduct assets from wallet (they're being lent out)
      const deductEvent = new CustomEvent('add-funds-to-wallet', {
        detail: { 
          asset: asset, 
          amount: -amount, // Negative to deduct
          source: 'lending-created'
        }
      });
      window.dispatchEvent(deductEvent);
      console.log("💸 [LENDING] Deducted from wallet:", { asset, amount });
      
      toast({
        title: "Empréstimo realizado",
        description: `Você emprestou ${amount} ${asset} com sucesso. Os tokens saíram da sua carteira e estão gerando juros de ${apy}% ao ano.`,
      });
      
      return true;
    } catch (error) {
      console.error("❌ [LENDING] Error creating lending position:", error);
      toast({
        title: "Erro ao emprestar",
        description: "Não foi possível processar seu empréstimo.",
        variant: "destructive",
      });
      return false;
    }
  };
  
  const withdrawLending = async (id: string, amount: number): Promise<boolean> => {
    try {
      console.log("🏦 [LENDING WITHDRAW] Starting withdrawal:", { id, amount });
      
      const position = lendingPositions.find(p => p.id === id);
      if (!position) {
        console.error("❌ [LENDING WITHDRAW] Position not found:", id);
        toast({
          title: "Posição não encontrada",
          description: "Não foi possível encontrar sua posição de empréstimo.",
          variant: "destructive"
        });
        return false;
      }
      
      console.log("📋 [LENDING WITHDRAW] Position details:", {
        asset: position.asset,
        principal: position.amount,
        interest: position.interest,
        totalAvailable: position.amount + position.interest
      });
      
      const result = withdrawLendingPosition(id, amount);
      
      if (!result.success) {
        console.error("❌ [LENDING WITHDRAW] Withdrawal failed:", result);
        toast({
          title: "Erro ao retirar",
          description: "Não foi possível processar sua retirada. Verifique se há liquidez suficiente no pool.",
          variant: "destructive"
        });
        return false;
      }
      
      // Add withdrawn amount back to user's wallet
      const addFundsEvent = new CustomEvent('add-funds-to-wallet', {
        detail: { 
          asset: position.asset, 
          amount: amount,
          source: 'lending-withdrawal'
        }
      });
      window.dispatchEvent(addFundsEvent);
      
      console.log("💰 [LENDING WITHDRAW] Credited to wallet:", { asset: position.asset, amount });
      
      // Update positions list
      if (result.removedPosition) {
        setLendingPositions(prev => {
          const updated = prev.filter(p => p.id !== id);
          console.log("🗑️ [LENDING WITHDRAW] Position removed, remaining:", updated.length);
          return updated;
        });
      } else if (result.newPosition) {
        setLendingPositions(prev => {
          const updated = prev.map(p => p.id === id ? result.newPosition! : p);
          console.log("📝 [LENDING WITHDRAW] Position updated:", result.newPosition);
          return updated;
        });
      }
      
      toast({
        title: "Resgate realizado",
        description: `Você resgatou ${amount} ${position.asset} com sucesso. O valor foi creditado na sua carteira.`,
      });
      
      return result.success;
    } catch (error) {
      console.error("❌ [LENDING WITHDRAW] Error:", error);
      toast({
        title: "Erro ao retirar",
        description: "Não foi possível processar sua retirada.",
        variant: "destructive",
      });
      return false;
    }
  };

  return {
    lendingPositions,
    setLendingPositions,
    createLendingPosition,
    withdrawLending
  };
};
