
import { useToast } from '@/components/ui/use-toast';
import { LendingPosition } from "@/types/wallet";
import { useWallet } from '@/contexts/WalletContext';
import {
  createLendingPosition as createLendingPositionService,
  withdrawLendingPosition
} from '@/services/crypto/lending';

export function useLendingOperations(
  setLendingPositions: React.Dispatch<React.SetStateAction<LendingPosition[]>>,
  setLoading: React.Dispatch<React.SetStateAction<boolean>>
) {
  const { toast } = useToast();
  const wallet = useWallet();

  const createLendingPosition = async (asset: string, amount: number, apy: number) => {
    try {
      setLoading(true);
      
      // Check if user has enough balance
      const userAsset = wallet.assets.find(a => a.symbol === asset);
      if (!userAsset || userAsset.amount < amount) {
        toast({
          title: "Saldo insuficiente",
          description: `Você não tem ${amount} ${asset} para emprestar.`,
          variant: "destructive"
        });
        return false;
      }
      
      // Create lending position
      const newPosition = createLendingPositionService(asset, amount, apy);
      
      // Update user's wallet (reduce balance of the asset)
      wallet.sellAsset(asset, amount, userAsset.value / userAsset.amount);
      
      setLendingPositions(prev => [newPosition, ...prev]);
      
      toast({
        title: "Empréstimo realizado",
        description: `Você emprestou ${amount} ${asset} com sucesso.`,
      });
      
      return true;
    } catch (error) {
      console.error("Error creating lending position:", error);
      toast({
        title: "Erro ao emprestar",
        description: "Não foi possível processar seu empréstimo.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };
  
  const withdrawLending = async (id: string, amount: number) => {
    try {
      setLoading(true);
      
      const result = withdrawLendingPosition(id, amount);
      
      if (!result.success) {
        toast({
          title: "Erro ao retirar",
          description: "Não foi possível processar sua retirada.",
          variant: "destructive"
        });
        return false;
      }
      
      setLendingPositions(prev => {
        // Find the position to get the asset symbol
        const position = prev.find(p => p.id === id);
        
        if (position) {
          // Add the withdrawn amount back to the user's wallet
          wallet.addAsset(position.asset, amount, amount); // Simplified; in reality, we'd use market value
          
          // Update positions list
          if (result.removedPosition) {
            return prev.filter(p => p.id !== id);
          } else if (result.newPosition) {
            return prev.map(p => p.id === id ? result.newPosition! : p);
          }
        }
        
        return prev;
      });
      
      toast({
        title: "Retirada realizada",
        description: `Você retirou ${amount} com sucesso.`,
      });
      
      return result.success;
    } catch (error) {
      console.error("Error withdrawing lending position:", error);
      toast({
        title: "Erro ao retirar",
        description: "Não foi possível processar sua retirada.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    createLendingPosition,
    withdrawLending
  };
}
