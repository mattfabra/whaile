
import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { InsurancePosition, InsurancePositionOperations } from './types/insuranceTypes';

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

export function useInsurancePositions() {
  const [insurancePositions, setInsurancePositions] = useState<InsurancePosition[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  
  // Load initial insurance positions
  useEffect(() => {
    // In a real world app, we would fetch positions from blockchain or API
    setInsurancePositions(mockPositions);
  }, []);
  
  // Função para adicionar posição de seguro
  const addInsurancePosition = (position: InsurancePosition) => {
    setInsurancePositions(prev => [...prev, position]);
  };
  
  // Função para renovar uma posição de seguro
  const renewInsurancePosition: InsurancePositionOperations['renewInsurancePosition'] = async (positionId: string) => {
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
  
  // Função para remover posição de seguro
  const removeInsurancePosition = (positionId: string) => {
    setInsurancePositions(prev => prev.filter(p => p.id !== positionId));
  };
  
  return {
    insurancePositions,
    addInsurancePosition,
    removeInsurancePosition,
    renewInsurancePosition,
    loading
  };
}
