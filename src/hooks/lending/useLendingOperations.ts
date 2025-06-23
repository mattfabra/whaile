
import { useToast } from '@/components/ui/use-toast';
import { LendingPosition } from "@/types/wallet";
import { useWallet } from '@/contexts/WalletContext';

export function useLendingOperations(
  setLendingPositions: React.Dispatch<React.SetStateAction<LendingPosition[]>>,
  setLoading: React.Dispatch<React.SetStateAction<boolean>>
) {
  const { toast } = useToast();
  const wallet = useWallet();

  // Redirect to the main wallet context operations
  const createLendingPosition = async (asset: string, amount: number, apy: number) => {
    try {
      setLoading(true);
      console.log("🏦 [HOOKS] Redirecting to wallet context for lending creation:", { asset, amount, apy });
      
      const success = await wallet.createLendingPosition(asset, amount, apy);
      
      if (success) {
        toast({
          title: "Empréstimo realizado",
          description: `Você emprestou ${amount} ${asset} com sucesso.`,
        });
      } else {
        toast({
          title: "Erro ao emprestar",
          description: "Não foi possível processar seu empréstimo.",
          variant: "destructive",
        });
      }
      
      return success;
    } catch (error) {
      console.error("❌ [HOOKS] Error creating lending position:", error);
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
      console.log("🏦 [HOOKS] Redirecting to wallet context for lending withdrawal:", { id, amount });
      
      const success = await wallet.withdrawLending(id, amount);
      
      if (success) {
        toast({
          title: "Retirada realizada",
          description: `Você retirou ${amount} com sucesso.`,
        });
      } else {
        toast({
          title: "Erro ao retirar",
          description: "Não foi possível processar sua retirada.",
          variant: "destructive"
        });
      }
      
      return success;
    } catch (error) {
      console.error("❌ [HOOKS] Error withdrawing lending position:", error);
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
