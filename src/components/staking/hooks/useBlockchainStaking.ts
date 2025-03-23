
import { useState } from 'react';
import { ethers } from 'ethers';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { useToast } from '@/hooks/use-toast';

// ABI simplificado para um contrato ERC20 com função de staking
const stakingABI = [
  // Função para fazer staking
  "function stake(uint256 amount) external",
  // Função para retirar tokens e recompensas
  "function withdraw(uint256 amount) external",
  // Função para consultar recompensas
  "function getReward() external view returns (uint256)",
  // Função para consultar quantidade em staking
  "function balanceOf(address account) external view returns (uint256)",
  // Evento emitido quando staking é feito
  "event Staked(address indexed user, uint256 amount)",
  // Evento emitido quando retirada é feita
  "event Withdrawn(address indexed user, uint256 amount)",
];

// Endereços dos contratos de staking (exemplos/placeholders)
const stakingContracts: Record<string, string> = {
  'ETH': '0x1234567890123456789012345678901234567890', // placeholder
  'BTC': '0x2345678901234567890123456789012345678901', // placeholder
  'SOL': '0x3456789012345678901234567890123456789012', // placeholder
};

export const useBlockchainStaking = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [transactionHash, setTransactionHash] = useState<string | null>(null);
  const { signer, isConnected, connect } = useWalletConnection();
  const { toast } = useToast();

  const stakeTokens = async (asset: string, amount: number): Promise<boolean> => {
    if (!isConnected) {
      toast({
        title: "Wallet não conectada",
        description: "Por favor conecte sua carteira para fazer staking",
        variant: "destructive",
      });
      
      try {
        await connect();
      } catch (error) {
        return false;
      }
    }

    if (!signer) {
      toast({
        title: "Signer não disponível",
        description: "Ocorreu um erro ao conectar à carteira",
        variant: "destructive",
      });
      return false;
    }

    const contractAddress = stakingContracts[asset];
    if (!contractAddress) {
      toast({
        title: "Contrato não encontrado",
        description: `Não há contrato de staking para ${asset}`,
        variant: "destructive",
      });
      return false;
    }

    try {
      setIsLoading(true);
      
      // Criar instância do contrato
      const stakingContract = new ethers.Contract(contractAddress, stakingABI, signer);
      
      // Converter o valor para a unidade menor (ex: ETH para wei)
      const amountInWei = ethers.parseEther(amount.toString());
      
      // Chamar a função de staking
      const tx = await stakingContract.stake(amountInWei);
      
      toast({
        title: "Transação enviada",
        description: `Sua transação de staking foi enviada e está sendo processada`,
      });
      
      // Aguardar confirmação
      const receipt = await tx.wait();
      
      setTransactionHash(receipt.hash);
      
      toast({
        title: "Staking confirmado",
        description: `Staking de ${amount} ${asset} concluído com sucesso!`,
      });
      
      return true;
    } catch (error) {
      console.error("Erro ao fazer staking:", error);
      
      // Tratamento detalhado de erros comuns
      let errorMessage = "Ocorreu um erro ao processar seu staking.";
      
      if (error instanceof Error) {
        if (error.message.includes("insufficient funds")) {
          errorMessage = "Saldo insuficiente para completar a transação.";
        } else if (error.message.includes("user rejected")) {
          errorMessage = "Transação rejeitada pelo usuário.";
        } else if (error.message.includes("gas")) {
          errorMessage = "Erro de cálculo de gas. Tente aumentar o limite de gas.";
        }
      }
      
      toast({
        title: "Erro ao fazer staking",
        description: errorMessage,
        variant: "destructive",
      });
      
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const withdrawTokens = async (asset: string, amount: number): Promise<boolean> => {
    if (!isConnected || !signer) {
      toast({
        title: "Wallet não conectada",
        description: "Por favor conecte sua carteira para fazer withdrawal",
        variant: "destructive",
      });
      return false;
    }

    const contractAddress = stakingContracts[asset];
    if (!contractAddress) {
      toast({
        title: "Contrato não encontrado",
        description: `Não há contrato de staking para ${asset}`,
        variant: "destructive",
      });
      return false;
    }

    try {
      setIsLoading(true);
      
      // Criar instância do contrato
      const stakingContract = new ethers.Contract(contractAddress, stakingABI, signer);
      
      // Converter o valor para a unidade menor (ex: ETH para wei)
      const amountInWei = ethers.parseEther(amount.toString());
      
      // Chamar a função de withdraw
      const tx = await stakingContract.withdraw(amountInWei);
      
      toast({
        title: "Transação enviada",
        description: `Sua transação de retirada foi enviada e está sendo processada`,
      });
      
      // Aguardar confirmação
      const receipt = await tx.wait();
      
      setTransactionHash(receipt.hash);
      
      toast({
        title: "Retirada confirmada",
        description: `Retirada de ${amount} ${asset} concluída com sucesso!`,
      });
      
      return true;
    } catch (error) {
      console.error("Erro ao fazer withdrawal:", error);
      
      // Tratamento detalhado de erros comuns
      let errorMessage = "Ocorreu um erro ao processar sua retirada.";
      
      if (error instanceof Error) {
        if (error.message.includes("insufficient staked amount")) {
          errorMessage = "Saldo insuficiente em staking para completar a retirada.";
        } else if (error.message.includes("user rejected")) {
          errorMessage = "Transação rejeitada pelo usuário.";
        }
      }
      
      toast({
        title: "Erro ao fazer retirada",
        description: errorMessage,
        variant: "destructive",
      });
      
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const getStakedBalance = async (asset: string, address: string): Promise<number> => {
    if (!signer) return 0;

    const contractAddress = stakingContracts[asset];
    if (!contractAddress) return 0;

    try {
      const stakingContract = new ethers.Contract(contractAddress, stakingABI, signer);
      const balance = await stakingContract.balanceOf(address);
      return parseFloat(ethers.formatEther(balance));
    } catch (error) {
      console.error("Erro ao consultar saldo em staking:", error);
      return 0;
    }
  };

  return {
    stakeTokens,
    withdrawTokens,
    getStakedBalance,
    isLoading,
    transactionHash
  };
};
