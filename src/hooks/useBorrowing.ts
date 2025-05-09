
import { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { BorrowingPosition } from "@/types/wallet";
import { useWallet } from '@/contexts/WalletContext';
import {
  loadBorrowingPositions,
  createBorrowingPosition as createBorrowingPositionService,
  repayBorrowingPosition,
} from '@/services/crypto/lending/lendingService';

export function useBorrowing() {
  const [borrowingPositions, setBorrowingPositions] = useState<BorrowingPosition[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const wallet = useWallet();

  // Load positions from localStorage
  useEffect(() => {
    const loadPositions = () => {
      const borrowingData = loadBorrowingPositions();
      setBorrowingPositions(borrowingData);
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

  const createBorrowingPosition = async (
    asset: string, 
    amount: number, 
    apr: number,
    collateralAsset: string,
    collateralAmount: number
  ) => {
    try {
      setLoading(true);
      
      // Check if user has enough collateral
      const userAsset = wallet.assets.find(a => a.symbol === collateralAsset);
      if (!userAsset || userAsset.amount < collateralAmount) {
        toast({
          title: "Colateral insuficiente",
          description: `Você não tem ${collateralAmount} ${collateralAsset} para usar como colateral.`,
          variant: "destructive"
        });
        return false;
      }
      
      // Calculate collateral value
      const collateralValue = userAsset.value / userAsset.amount * collateralAmount;
      
      // Create borrowing position
      const newPosition = createBorrowingPositionService(
        asset, 
        amount, 
        apr, 
        collateralAsset, 
        collateralAmount, 
        collateralValue
      );
      
      // Update user's wallet (reduce collateral and add borrowed asset)
      wallet.sellAsset(collateralAsset, collateralAmount, userAsset.value / userAsset.amount);
      wallet.addAsset(asset, amount, amount); // Simplified; in reality, we'd use market value
      
      setBorrowingPositions(prev => [newPosition, ...prev]);
      
      toast({
        title: "Empréstimo tomado",
        description: `Você tomou emprestado ${amount} ${asset} usando ${collateralAmount} ${collateralAsset} como colateral.`,
      });
      
      return true;
    } catch (error) {
      console.error("Error creating borrowing position:", error);
      toast({
        title: "Erro ao tomar empréstimo",
        description: "Não foi possível processar seu pedido de empréstimo.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };
  
  const repayBorrowing = async (id: string, amount: number) => {
    try {
      setLoading(true);
      
      // Find the position to get the asset symbol
      const position = borrowingPositions.find(p => p.id === id);
      
      if (!position) {
        toast({
          title: "Posição não encontrada",
          description: "Não foi possível encontrar sua posição de empréstimo.",
          variant: "destructive"
        });
        return false;
      }
      
      // Check if user has enough of the asset to repay
      const userAsset = wallet.assets.find(a => a.symbol === position.asset);
      if (!userAsset || userAsset.amount < amount) {
        toast({
          title: "Saldo insuficiente",
          description: `Você não tem ${amount} ${position.asset} para repagar.`,
          variant: "destructive"
        });
        return false;
      }
      
      const result = repayBorrowingPosition(id, amount);
      
      if (!result.success) {
        toast({
          title: "Erro ao repagar",
          description: "Não foi possível processar seu pagamento.",
          variant: "destructive"
        });
        return false;
      }
      
      // Reduce the amount from the user's wallet
      wallet.sellAsset(position.asset, amount, userAsset.value / userAsset.amount);
      
      // If fully repaid, return collateral
      if (result.removedPosition) {
        wallet.addAsset(
          position.collateral.asset, 
          position.collateral.amount, 
          position.collateral.value
        );
      }
      
      // Update positions list
      if (result.removedPosition) {
        setBorrowingPositions(prev => prev.filter(p => p.id !== id));
      } else if (result.newPosition) {
        setBorrowingPositions(prev => prev.map(p => p.id === id ? result.newPosition! : p));
      }
      
      toast({
        title: "Pagamento realizado",
        description: `Você repagou ${amount} ${position.asset} com sucesso.`,
      });
      
      return result.success;
    } catch (error) {
      console.error("Error repaying borrowing position:", error);
      toast({
        title: "Erro ao repagar",
        description: "Não foi possível processar seu pagamento.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    borrowingPositions,
    loading,
    createBorrowingPosition,
    repayBorrowing
  };
}
