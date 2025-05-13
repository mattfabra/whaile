
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useWallet } from '@/contexts/WalletContext';
import { FullCoverageOperations, InsurancePosition } from './types/insuranceTypes';
import { calculatePremiums } from '@/components/insurance/fullCoverage/utils';

export function useFullCoverage(): FullCoverageOperations & { loading: boolean } {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const wallet = useWallet();
  
  // Função para criar Full Coverage Pack
  const createFullCoveragePack = async (amount: number) => {
    setLoading(true);
    
    try {
      // Calcular o valor do prêmio
      const premiums = calculatePremiums(amount.toString());
      const premiumValue = parseFloat(premiums.total);

      // Verificar se o usuário tem saldo suficiente
      if (wallet.balance < premiumValue) {
        toast({
          title: "Saldo insuficiente",
          description: `Você precisa de $${premiumValue} para adquirir este seguro`,
          variant: "destructive",
        });
        return null;
      }
      
      // Simular interação com smart contract
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Descontar valor da carteira do usuário
      wallet.addFunds(-premiumValue);
      
      // Gerar NFT para o seguro (apenas simulação)
      const nftId = `NFT-FC-${Date.now().toString().slice(-6)}`;
      
      // Criar posição de seguro
      const newPosition: InsurancePosition = {
        id: `FULL-${Date.now()}`,
        type: "full",
        coverageAmount: amount,
        premium: premiumValue,
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(), // 180 dias
        status: "active",
        service: "Full Coverage Pack",
        nftId: nftId
      };
      
      toast({
        title: "Seguro ativado",
        description: `Seu Full Coverage Pack está ativo com cobertura de $${amount}`,
      });
      
      return newPosition;
    } catch (error) {
      console.error("Erro ao criar Full Coverage Pack:", error);
      
      toast({
        title: "Erro",
        description: "Falha ao ativar o Full Coverage Pack",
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
