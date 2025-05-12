
import { useState, useEffect } from 'react';
import { useLending } from './useLending';
import { useBorrowing } from './useBorrowing';
import { useInsurancePools } from './useInsurancePools';
import { calculateLendingTotals } from '@/services/crypto/lending/lendingService';
import { useToast } from '@/hooks/use-toast';

export type InsurancePosition = {
  id: string;
  type: "blockchain" | "p2p" | "full";
  coverageAmount: number;
  premium: number;
  startDate: string;
  endDate: string;
  status: "active" | "expired" | "pending" | "paid";
  service?: string;
  apy?: number;
  yield?: number;
  nftId?: string;
};

// Mock data for demonstration
const mockPositions: InsurancePosition[] = [
  {
    id: "POL-5432-9876",
    type: "blockchain",
    coverageAmount: 5000,
    premium: 250,
    startDate: "2024-05-01",
    endDate: "2024-11-01",
    status: "active",
    service: "Smart Contract Protection",
    nftId: "NFT-123456"
  },
  {
    id: "P2P-1234-5678",
    type: "p2p",
    coverageAmount: 3000,
    premium: 90,
    startDate: "2024-04-15",
    endDate: "2025-04-15",
    status: "active",
    apy: 8.5,
    yield: 255
  },
  {
    id: "FULL-9876-5432",
    type: "full",
    coverageAmount: 10000,
    premium: 720,
    startDate: "2024-05-10",
    endDate: "2024-11-10",
    status: "active",
    service: "Full Coverage"
  }
];

export function useInsurance() {
  const [totals, setTotals] = useState({ totalLent: 0, totalBorrowed: 0 });
  const [insurancePositions, setInsurancePositions] = useState<InsurancePosition[]>([]);
  const [loading, setLoading] = useState(false);
  
  const { toast } = useToast();
  const lending = useLending();
  const borrowing = useBorrowing();
  const insurancePools = useInsurancePools();
  
  // Carregar posições de seguro iniciais
  useEffect(() => {
    // No mundo real, buscaríamos do blockchain ou API
    setInsurancePositions(mockPositions);
  }, []);
  
  // Recalculate totals when positions change
  useEffect(() => {
    const { totalLent, totalBorrowed } = calculateLendingTotals();
    setTotals({ totalLent, totalBorrowed });
  }, [lending.lendingPositions, borrowing.borrowingPositions]);
  
  // Função para criar nova posição de blockchain insurance
  const createBlockchainInsurance = async (amount: number, coverageType: string) => {
    setLoading(true);
    
    try {
      // Simulação de chamada à blockchain
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const newPosition: InsurancePosition = {
        id: `BC-${Date.now()}`,
        type: "blockchain",
        coverageAmount: amount,
        premium: amount * 0.05,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(), // 180 dias
        status: "active",
        service: coverageType,
        nftId: `NFT-${Math.floor(Math.random() * 1000000)}`
      };
      
      setInsurancePositions(prev => [...prev, newPosition]);
      
      toast({
        title: "Seguro contratado",
        description: `Blockchain insurance ativo para ${coverageType}`,
      });
      
      return newPosition;
    } catch (error) {
      console.error("Erro ao criar seguro blockchain:", error);
      
      toast({
        title: "Erro",
        description: "Falha ao contratar seguro blockchain",
        variant: "destructive",
      });
      
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  // Função para criar posição no pool P2P
  const joinP2PInsurancePool = async (amount: number, asset: string) => {
    setLoading(true);
    
    try {
      // Simulação de chamada à blockchain
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const newPosition: InsurancePosition = {
        id: `P2P-${Date.now()}`,
        type: "p2p",
        coverageAmount: amount * 0.9, // 90% do valor é considerado como cobertura
        premium: amount * 0.01, // 1% de taxa de serviço
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 365 dias
        status: "active",
        apy: 8.5,
        yield: amount * 0.085 // 8.5% de rendimento anual
      };
      
      setInsurancePositions(prev => [...prev, newPosition]);
      
      toast({
        title: "Posição criada",
        description: `Você entrou no pool P2P com ${amount} ${asset}`,
      });
      
      return newPosition;
    } catch (error) {
      console.error("Erro ao entrar no pool P2P:", error);
      
      toast({
        title: "Erro",
        description: "Falha ao entrar no pool P2P",
        variant: "destructive",
      });
      
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  // Função para criar um full coverage pack
  const createFullCoveragePack = async (amount: number) => {
    setLoading(true);
    
    try {
      // Simulação de chamada à blockchain
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const blockchainPremium = amount * 0.05;
      const p2pPremium = amount * 0.03;
      const totalBeforeDiscount = blockchainPremium + p2pPremium;
      const discount = totalBeforeDiscount * 0.1;
      const finalPremium = totalBeforeDiscount - discount;
      
      const newPosition: InsurancePosition = {
        id: `FULL-${Date.now()}`,
        type: "full",
        coverageAmount: amount,
        premium: finalPremium,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 dias
        status: "active",
        service: "Full Coverage Pack"
      };
      
      setInsurancePositions(prev => [...prev, newPosition]);
      
      toast({
        title: "Pacote ativado",
        description: `Full Coverage Pack ativado com cobertura de ${amount} USD`,
      });
      
      return newPosition;
    } catch (error) {
      console.error("Erro ao criar Full Coverage Pack:", error);
      
      toast({
        title: "Erro",
        description: "Falha ao ativar Full Coverage Pack",
        variant: "destructive",
      });
      
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  // Função para renovar uma posição de seguro
  const renewInsurancePosition = async (positionId: string) => {
    setLoading(true);
    
    try {
      // Encontrar a posição para renovar
      const position = insurancePositions.find(p => p.id === positionId);
      
      if (!position) {
        throw new Error("Posição não encontrada");
      }
      
      // Calcular nova data de término
      const newEndDate = new Date();
      if (position.type === "full") {
        newEndDate.setDate(newEndDate.getDate() + 30); // +30 dias para Full Coverage
      } else if (position.type === "blockchain") {
        newEndDate.setDate(newEndDate.getDate() + 180); // +180 dias para Blockchain
      } else {
        newEndDate.setDate(newEndDate.getDate() + 365); // +365 dias para P2P
      }
      
      // Atualizar a posição
      setInsurancePositions(prev => prev.map(p => {
        if (p.id === positionId) {
          return {
            ...p,
            endDate: newEndDate.toISOString(),
            status: "active"
          };
        }
        return p;
      }));
      
      toast({
        title: "Renovação concluída",
        description: `Posição ${positionId} renovada com sucesso`,
      });
      
      return true;
    } catch (error) {
      console.error("Erro ao renovar posição:", error);
      
      toast({
        title: "Erro",
        description: "Falha ao renovar posição de seguro",
        variant: "destructive",
      });
      
      return false;
    } finally {
      setLoading(false);
    }
  };
  
  // Função para resgatar de pool P2P
  const withdrawFromP2PPool = async (positionId: string) => {
    setLoading(true);
    
    try {
      // Encontrar a posição para resgate
      const position = insurancePositions.find(p => p.id === positionId);
      
      if (!position || position.type !== "p2p") {
        throw new Error("Posição P2P não encontrada");
      }
      
      // Remover a posição
      setInsurancePositions(prev => prev.filter(p => p.id !== positionId));
      
      toast({
        title: "Resgate concluído",
        description: `Sua contribuição e rendimentos foram resgatados com sucesso`,
      });
      
      return true;
    } catch (error) {
      console.error("Erro ao resgatar de pool P2P:", error);
      
      toast({
        title: "Erro",
        description: "Falha ao resgatar contribuição do pool P2P",
        variant: "destructive",
      });
      
      return false;
    } finally {
      setLoading(false);
    }
  };
  
  return {
    // Lending properties and methods
    lendingPositions: lending.lendingPositions,
    createLendingPosition: lending.createLendingPosition,
    withdrawLending: lending.withdrawLending,
    
    // Borrowing properties and methods
    borrowingPositions: borrowing.borrowingPositions,
    createBorrowingPosition: borrowing.createBorrowingPosition,
    repayBorrowing: borrowing.repayBorrowing,
    
    // Insurance properties and methods
    insurancePools: insurancePools.contributions,
    insurancePositions,
    createBlockchainInsurance,
    joinP2PInsurancePool,
    createFullCoveragePack,
    renewInsurancePosition,
    withdrawFromP2PPool,
    
    // Shared properties
    loading: loading || lending.loading || borrowing.loading || insurancePools.loading,
    totals
  };
}
