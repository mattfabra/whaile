
import { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { BorrowingPosition } from "@/types/wallet";
import { useWallet } from '@/contexts/WalletContext';
import { uiT, uiTf } from '@/lib/i18n/messages';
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
          title: uiT("borrow.toast.insufficientCollateral"),
          description: uiTf("borrow.toast.insufficientCollateralDesc", collateralAmount, collateralAsset),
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
        title: uiT("borrow.toast.borrowed"),
        description: uiTf("borrow.toast.borrowedDesc", amount, asset, collateralAmount, collateralAsset),
      });
      
      return true;
    } catch (error) {
      console.error("Error creating borrowing position:", error);
      toast({
        title: uiT("borrow.toast.borrowError"),
        description: uiT("borrow.toast.borrowErrorDesc"),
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
          title: uiT("borrow.toast.positionNotFound"),
          description: uiT("borrow.toast.positionNotFoundDesc"),
          variant: "destructive"
        });
        return false;
      }
      
      // Check if user has enough of the asset to repay
      const userAsset = wallet.assets.find(a => a.symbol === position.asset);
      if (!userAsset || userAsset.amount < amount) {
        toast({
          title: uiT("borrow.toast.insufficientBalance"),
          description: uiTf("borrow.toast.insufficientBalanceDesc", amount, position.asset),
          variant: "destructive"
        });
        return false;
      }
      
      const result = repayBorrowingPosition(id, amount);
      
      if (!result.success) {
        toast({
          title: uiT("borrow.toast.repayError"),
          description: uiT("borrow.toast.repayErrorDesc"),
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
        title: uiT("borrow.toast.repaySuccess"),
        description: uiTf("borrow.toast.repaySuccessDesc", amount, position.asset),
      });
      
      return result.success;
    } catch (error) {
      console.error("Error repaying borrowing position:", error);
      toast({
        title: uiT("borrow.toast.repayError"),
        description: uiT("borrow.toast.repayErrorDesc"),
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
