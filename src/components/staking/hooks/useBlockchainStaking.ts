
import { useState } from 'react';
import { ethers } from 'ethers';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { useToast } from '@/hooks/use-toast';
import { stakingConfig } from '../config';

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

export const useBlockchainStaking = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [transactionHash, setTransactionHash] = useState<string | null>(null);
  const { signer: unifiedSigner, isConnected: unifiedConnected, chainId: unifiedChainId } = useUnifiedWallet();
  const { chainId: externalChainId, connect } = useWalletConnection();
  const { toast } = useToast();
  
  // Priorizar chainId unificado, fallback para externo
  const chainId = unifiedChainId ?? externalChainId;
  const signer = unifiedSigner;
  const isConnected = unifiedConnected;

  // Verificar se a rede atual é suportada (incluindo testnets)
  const isNetworkSupported = () => {
    if (!chainId) return false;
    
    // Verificar redes principais
    const isMainnetSupported = stakingConfig.supportedNetworks.some(network => network.id === chainId);
    
    // Verificar redes de teste
    const isTestnetSupported = stakingConfig.testNetworks.some(network => network.id === chainId);
    
    return isMainnetSupported || isTestnetSupported;
  };
  
  // Verificar se estamos em uma testnet
  const isTestNetwork = () => {
    if (!chainId) return false;
    return stakingConfig.testNetworks.some(network => network.id === chainId);
  };
  
  // Obter o nome da rede atual
  const getCurrentNetworkName = (): string => {
    if (!chainId) return "Desconhecida";
    
    // Verificar redes principais
    const mainnet = stakingConfig.supportedNetworks.find(network => network.id === chainId);
    if (mainnet) return mainnet.name;
    
    // Verificar redes de teste
    const testnet = stakingConfig.testNetworks.find(network => network.id === chainId);
    if (testnet) return testnet.name;
    
    return "Rede desconhecida";
  };

  // Obter o endereço do contrato baseado na rede atual
  const getContractAddress = (asset: string): string | null => {
    if (isTestNetwork()) {
      return stakingConfig.testnetContracts[asset] || null;
    } else {
      return stakingConfig.stakingContracts[asset] || null;
    }
  };

  const stakeTokens = async (asset: string, amount: number): Promise<boolean> => {
    if (!isConnected) {
      toast({
        title: "Carteira não conectada",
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

    if (!isNetworkSupported()) {
      toast({
        title: "Rede não suportada",
        description: "Por favor, conecte-se a uma rede blockchain suportada ou testnet",
        variant: "destructive",
      });
      return false;
    }

    const contractAddress = getContractAddress(asset);
    if (!contractAddress) {
      toast({
        title: "Contrato não encontrado",
        description: `Não há contrato de staking para ${asset} na rede atual`,
        variant: "destructive",
      });
      return false;
    }

    // Validar limites de staking
    if (amount < stakingConfig.limits.minStakeAmount) {
      toast({
        title: "Valor muito baixo",
        description: `O valor mínimo para staking é ${stakingConfig.limits.minStakeAmount} ${asset}`,
        variant: "destructive",
      });
      return false;
    }

    if (amount > stakingConfig.limits.maxStakeAmount) {
      toast({
        title: "Valor muito alto",
        description: `O valor máximo para staking é ${stakingConfig.limits.maxStakeAmount} ${asset}`,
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
      
      const networkName = getCurrentNetworkName();
      const testnetMessage = isTestNetwork() 
        ? ` na rede de teste ${networkName}`
        : "";
      
      toast({
        title: "Staking confirmado",
        description: `Staking de ${amount} ${asset} concluído com sucesso${testnetMessage}!`,
      });
      
      return true;
    } catch (error) {
      console.error("Erro ao fazer staking:", error);
      
      // Tratamento detalhado de erros comuns
      let errorMessage = "Ocorreu um erro ao processar seu staking.";
      
      if (error instanceof Error) {
        if (error.message.includes("insufficient funds")) {
          errorMessage = `Saldo insuficiente para completar a transação. Se você está em uma testnet, obtenha tokens de teste gratuitos em um faucet.`;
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
        title: "Carteira não conectada",
        description: "Por favor conecte sua carteira para fazer withdrawal",
        variant: "destructive",
      });
      return false;
    }

    if (!isNetworkSupported()) {
      toast({
        title: "Rede não suportada",
        description: "Por favor, conecte-se a uma rede blockchain suportada ou testnet",
        variant: "destructive",
      });
      return false;
    }

    const contractAddress = getContractAddress(asset);
    if (!contractAddress) {
      toast({
        title: "Contrato não encontrado",
        description: `Não há contrato de staking para ${asset} na rede atual`,
        variant: "destructive",
      });
      return false;
    }

    // Validar limite mínimo de retirada
    if (amount < stakingConfig.limits.minWithdrawAmount) {
      toast({
        title: "Valor muito baixo",
        description: `O valor mínimo para retirada é ${stakingConfig.limits.minWithdrawAmount} ${asset}`,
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
      
      const networkName = getCurrentNetworkName();
      const testnetMessage = isTestNetwork() 
        ? ` na rede de teste ${networkName}`
        : "";
      
      toast({
        title: "Retirada confirmada",
        description: `Retirada de ${amount} ${asset} concluída com sucesso${testnetMessage}!`,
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
        } else if (error.message.includes("insufficient funds")) {
          errorMessage = "Saldo insuficiente para cobrir o gas da transação. Se você está em uma testnet, obtenha mais tokens de teste em um faucet.";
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

    const contractAddress = getContractAddress(asset);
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
    transactionHash,
    isNetworkSupported,
    isTestNetwork,
    getCurrentNetworkName
  };
};
