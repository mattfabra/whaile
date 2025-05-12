
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { P2PInsuranceOperations, InsurancePosition } from './types/insuranceTypes';

export function useP2PInsurance(): P2PInsuranceOperations & { loading: boolean } {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  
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
  
  // Função para resgatar de pool P2P
  const withdrawFromP2PPool = async (positionId: string) => {
    setLoading(true);
    
    try {
      // Simulação de chamada à blockchain
      await new Promise(resolve => setTimeout(resolve, 1000));
      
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
    joinP2PInsurancePool,
    withdrawFromP2PPool,
    loading
  };
}
