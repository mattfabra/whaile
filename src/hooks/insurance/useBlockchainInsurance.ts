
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
      let oracleRate = 0.005; // taxa padrão de oracle
      let networkRate = 0.0025; // taxa padrão de rede
      
      switch (coverageType.toLowerCase()) {
        case 'smart-contract':
          premiumRate = 0.08;
          oracleRate = 0.008;
          networkRate = 0.004;
          break;
        case 'flight':
          premiumRate = 0.04;
          oracleRate = 0.006;
          networkRate = 0.002;
          break;
        case 'event':
          premiumRate = 0.05;
          oracleRate = 0.005;
          networkRate = 0.0025;
          break;
        case 'delivery':
          premiumRate = 0.03;
          oracleRate = 0.004;
          networkRate = 0.0015;
          break;
        case 'exchange':
          premiumRate = 0.06;
          oracleRate = 0.007;
          networkRate = 0.003;
          break;
      }
      
      // Calcular prêmio com taxas adicionais
      const premium = amount * premiumRate;
      const oracleFee = amount * oracleRate;
      const networkFee = amount * networkRate;
      const totalPremium = premium + oracleFee + networkFee;
      
      // Gerar ID baseado no tipo de cobertura
      const coveragePrefix = coverageType.substring(0, 3).toUpperCase();
      const uniqueId = `BC-${coveragePrefix}-${Date.now()}`;
      
      const newPosition: InsurancePosition = {
        id: uniqueId,
        type: "blockchain",
        coverageAmount: amount,
        premium: totalPremium,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(), // 180 dias
        status: "active",
        service: coverageType,
        nftId: `NFT-${coveragePrefix}-${Math.floor(Math.random() * 1000000)}`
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
