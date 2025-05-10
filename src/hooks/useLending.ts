import { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { LendingPosition } from "@/types/wallet";
import { useWallet } from '@/contexts/WalletContext';
import {
  loadLendingPositions,
  createLendingPosition as createLendingPositionService,
  withdrawLendingPosition,
  calculateLendingTotals
} from '@/services/crypto/lending';  // Updated import

export function useLending() {
  const [lendingPositions, setLendingPositions] = useState<LendingPosition[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const wallet = useWallet();

  // Load positions from localStorage
  useEffect(() => {
    const loadPositions = () => {
      const lendingData = loadLendingPositions();
      setLendingPositions(lendingData);
    };
    
    loadPositions();
    
    // Listen for portfolio updates
    const handlePortfolioUpdate = () => {
      loadPositions();
    };
    
    window.addEventListener('portfolio-updated', handlePortfolioUpdate);
    
    return () => {
      window.removeEventListener('portfolio-updated', handlePortfolioUpdate);
    };
  }, []);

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
      
      // Find the position to get the asset symbol
      const position = lendingPositions.find(p => p.id === id);
      
      if (position) {
        // Add the withdrawn amount back to the user's wallet
        wallet.addAsset(position.asset, amount, amount); // Simplified; in reality, we'd use market value
        
        // Update positions list
        if (result.removedPosition) {
          setLendingPositions(prev => prev.filter(p => p.id !== id));
        } else if (result.newPosition) {
          setLendingPositions(prev => prev.map(p => p.id === id ? result.newPosition! : p));
        }
        
        toast({
          title: "Retirada realizada",
          description: `Você retirou ${amount} ${position.asset} com sucesso.`,
        });
      }
      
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
    lendingPositions,
    loading,
    createLendingPosition,
    withdrawLending
  };
}
