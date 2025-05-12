
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { FullCoverageOperations, InsurancePosition } from './types/insuranceTypes';

export function useFullCoverage(): FullCoverageOperations & { loading: boolean } {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  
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
  
  return {
    createFullCoveragePack,
    loading
  };
}
