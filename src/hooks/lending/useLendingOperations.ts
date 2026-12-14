
import { useToast } from '@/components/ui/use-toast';
import { LendingPosition } from "@/types/wallet";
import { useWallet } from '@/contexts/WalletContext';
import { uiT, uiTf } from '@/lib/i18n/messages';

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
          title: uiT('lend.toast.lentTitle'),
          description: uiTf('lend.toast.lentDesc', amount, asset),
        });
      } else {
        toast({
          title: uiT('lend.toast.lendError'),
          description: uiT('lend.toast.lendErrorDesc'),
          variant: "destructive",
        });
      }
      
      return success;
    } catch (error) {
      console.error("❌ [HOOKS] Error creating lending position:", error);
      toast({
        title: uiT('lend.toast.lendError'),
        description: uiT('lend.toast.lendErrorDesc'),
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
          title: uiT('lend.toast.withdrawTitle'),
          description: uiTf('lend.toast.withdrawDesc', amount),
        });
      } else {
        toast({
          title: uiT('lend.toast.withdrawError'),
          description: uiT('lend.toast.withdrawErrorDesc'),
          variant: "destructive"
        });
      }
      
      return success;
    } catch (error) {
      console.error("❌ [HOOKS] Error withdrawing lending position:", error);
      toast({
        title: uiT('lend.toast.withdrawError'),
        description: uiT('lend.toast.withdrawErrorDesc'),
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
