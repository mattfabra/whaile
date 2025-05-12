
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { BlockchainInsuranceOperations, InsurancePosition } from './types/insuranceTypes';

export function useBlockchainInsurance(): BlockchainInsuranceOperations & { loading: boolean } {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  
  // Função para criar nova posição de blockchain insurance
  const createBlockchainInsurance = async (amount: number, coverageType: string) => {
    setLoading(true);
    
    try {
      // Simulação de chamada à blockchain
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Determinar taxa de prêmio baseada no tipo de cobertura
      let premiumRate = 0.05; // taxa padrão
      
      switch (coverageType.toLowerCase()) {
        case 'smart-contract':
          premiumRate = 0.08;
          break;
        case 'flight':
          premiumRate = 0.04;
          break;
        case 'event':
          premiumRate = 0.05;
          break;
        case 'delivery':
          premiumRate = 0.03;
          break;
        case 'exchange':
          premiumRate = 0.06;
          break;
      }
      
      const premium = amount * premiumRate;
      
      const newPosition: InsurancePosition = {
        id: `BC-${coverageType.substring(0, 2).toUpperCase()}-${Date.now()}`,
        type: "blockchain",
        coverageAmount: amount,
        premium: premium,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(), // 180 dias
        status: "active",
        service: coverageType,
        nftId: `NFT-${coverageType.substring(0, 2).toUpperCase()}-${Math.floor(Math.random() * 1000000)}`
      };
      
      toast({
        title: "Seguro contratado",
        description: `Blockchain insurance ativo para ${coverageType}`
      });
      
      return newPosition;
    } catch (error) {
      console.error("Erro ao criar seguro blockchain:", error);
      
      toast({
        title: "Erro",
        description: "Falha ao contratar seguro blockchain",
        variant: "destructive"
      });
      
      return null;
    } finally {
      setLoading(false);
    }
  };
  
  return {
    createBlockchainInsurance,
    loading
  };
}
