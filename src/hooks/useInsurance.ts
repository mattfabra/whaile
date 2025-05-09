
import { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { LendingPosition, BorrowingPosition } from "@/types/wallet";
import { useWallet } from '@/contexts/WalletContext';
import {
  loadLendingPositions,
  loadBorrowingPositions,
  createLendingPosition as createLendingPositionService,
  createBorrowingPosition as createBorrowingPositionService,
  withdrawLendingPosition,
  repayBorrowingPosition,
  calculateLendingTotals
} from '@/services/crypto/lending/lendingService';

// Types required by P2PInsuranceDashboard
import {
  InsuranceContribution,
  InsurancePolicy,
  InsuranceClaim
} from '@/services/crypto/types';

export function useInsurance() {
  const [lendingPositions, setLendingPositions] = useState<LendingPosition[]>([]);
  const [borrowingPositions, setBorrowingPositions] = useState<BorrowingPosition[]>([]);
  const [loading, setLoading] = useState(false);
  const [totals, setTotals] = useState({ totalLent: 0, totalBorrowed: 0 });
  
  // Add the missing properties required by P2PInsuranceDashboard
  const [contributions, setContributions] = useState<InsuranceContribution[]>([]);
  const [policies, setPolicies] = useState<InsurancePolicy[]>([]);
  const [claims, setClaims] = useState<InsuranceClaim[]>([]);
  
  const { toast } = useToast();
  const wallet = useWallet();

  // Load positions from localStorage
  useEffect(() => {
    const loadPositions = () => {
      const lendingData = loadLendingPositions();
      const borrowingData = loadBorrowingPositions();
      setLendingPositions(lendingData);
      setBorrowingPositions(borrowingData);
      
      const { totalLent, totalBorrowed } = calculateLendingTotals();
      setTotals({ totalLent, totalBorrowed });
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

  // Mock implementations for the missing methods
  const contributeToPool = async (poolId: string, amount: number, token: string) => {
    try {
      setLoading(true);
      toast({ title: "Contribuição simulada", description: "Esta é uma operação simulada" });
      
      // Return a mock object
      return {
        id: `contrib-${Date.now()}`,
        userId: wallet.assets[0]?.symbol || "user1",
        poolId,
        amount,
        token,
        apy: 5.5,
        startDate: new Date().toISOString(),
        rewards: 0,
        poolShare: 0.5,
      };
    } catch (error) {
      console.error("Error contributing to pool:", error);
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  const createClaim = async (policyId: string, amount: number, reason: string, evidence: string) => {
    try {
      setLoading(true);
      toast({ title: "Sinistro criado", description: "Esta é uma operação simulada" });
      
      // Return a mock object
      return {
        id: `claim-${Date.now()}`,
        policyId,
        userId: "user1",
        amount,
        reason,
        evidence,
        status: 'pending',
        votes: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error("Error creating claim:", error);
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  const claimRewards = async (contributionId: string) => {
    try {
      setLoading(true);
      toast({ title: "Recompensa reclamada", description: "Esta é uma operação simulada" });
      return 0.5; // Mock reward amount
    } catch (error) {
      console.error("Error claiming rewards:", error);
      return 0;
    } finally {
      setLoading(false);
    }
  };

  // Original methods from useInsurance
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
      
      const { totalLent, totalBorrowed } = calculateLendingTotals();
      setTotals({ totalLent, totalBorrowed });
      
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
      
      const { totalLent, totalBorrowed } = calculateLendingTotals();
      setTotals({ totalLent, totalBorrowed });
      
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
        
        const { totalLent, totalBorrowed } = calculateLendingTotals();
        setTotals({ totalLent, totalBorrowed });
        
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
      
      const { totalLent, totalBorrowed } = calculateLendingTotals();
      setTotals({ totalLent, totalBorrowed });
      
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
    lendingPositions,
    borrowingPositions,
    loading,
    totals,
    createLendingPosition,
    createBorrowingPosition,
    withdrawLending,
    repayBorrowing,
    // Add the missing properties
    contributions,
    policies,
    claims,
    contributeToPool,
    createClaim,
    claimRewards
  };
}
