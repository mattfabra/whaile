
import React from 'react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { Info, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { stakingConfig } from './config';
import { Button } from '../ui/button';
import { useBlockchainStaking } from './hooks/useBlockchainStaking';

export const StakingNetworkAlert: React.FC = () => {
  const { isConnected: unifiedConnected } = useUnifiedWallet();
  const { chainId, isConnected: externalConnected } = useWalletConnection();
  const { isTestNetwork, getCurrentNetworkName } = useBlockchainStaking();
  
  // Detectar qual carteira está sendo usada
  const isUsingWhAiLe = unifiedConnected && !externalConnected;
  
  // Se chainId for null (WhAiLe wallet), assumir Ethereum Mainnet por padrão
  const effectiveChainId = chainId ?? 1; // 1 = Ethereum Mainnet
  
  console.log('🚨 [NETWORK ALERT] ChainId:', chainId, '| Effective:', effectiveChainId, '| Using WhAiLe:', isUsingWhAiLe);
  
  // Se não estiver conectado em nenhuma carteira, mostrar apenas um prompt para conectar
  if (!unifiedConnected && !externalConnected) {
    return (
      <Alert variant="default" className="mb-4 bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800">
        <div className="flex items-start gap-2">
          <Info className="h-5 w-5 text-blue-500 mt-0.5" />
          <div className="flex-1">
            <AlertTitle className="text-blue-700 dark:text-blue-400">
              Carteira não conectada
            </AlertTitle>
            <AlertDescription className="text-blue-600 dark:text-blue-300">
              Conecte ou crie sua carteira para fazer staking e gerenciar suas posições.
            </AlertDescription>
          </div>
        </div>
      </Alert>
    );
  }

  // Verificar se está conectado a uma rede suportada usando o chainId efetivo
  const isMainnetSupported = stakingConfig.supportedNetworks.some(network => network.id === effectiveChainId);
  const isTestnetSupported = stakingConfig.testNetworks.some(network => network.id === effectiveChainId);
  const isNetworkSupported = isMainnetSupported || isTestnetSupported;
  
  if (!isNetworkSupported) {
    // Encontrar redes suportadas para sugerir
    const supportedNetworkNames = [
      ...stakingConfig.supportedNetworks.map(n => n.name),
      ...stakingConfig.testNetworks.map(n => n.name)
    ].join(', ');
    
    return (
      <Alert variant="destructive" className="mb-4">
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-5 w-5 mt-0.5" />
          <div>
            <AlertTitle>
              Rede Não Suportada
            </AlertTitle>
            <AlertDescription>
              Por favor, mude para uma das seguintes redes compatíveis: {supportedNetworkNames}.
            </AlertDescription>
          </div>
        </div>
      </Alert>
    );
  }

  // Se estiver em uma testnet
  if (isTestNetwork()) {
    const networkName = getCurrentNetworkName();
    
    return (
      <Alert variant="default" className="mb-4 bg-blue-50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800">
        <div className="flex items-start gap-2">
          <Info className="h-5 w-5 text-blue-500 mt-0.5" />
          <div>
            <AlertTitle className="text-blue-700 dark:text-blue-400">
              Modo Testnet Ativo
            </AlertTitle>
            <AlertDescription className="text-blue-600 dark:text-blue-300">
              Você está conectado à rede de teste {networkName}. Você pode fazer staking com tokens de teste sem usar dinheiro real.
            </AlertDescription>
          </div>
        </div>
      </Alert>
    );
  }

  // Se estiver tudo ok em mainnet
  const networkName = stakingConfig.supportedNetworks.find(n => n.id === effectiveChainId)?.name || 'Ethereum Mainnet';
  const walletInfo = isUsingWhAiLe ? ' usando WhAiLe Wallet' : '';
  
  return (
    <Alert variant="default" className="mb-4 bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800">
      <div className="flex items-start gap-2">
        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
        <div>
          <AlertTitle className="text-green-700 dark:text-green-400">
            Rede Blockchain Conectada
          </AlertTitle>
          <AlertDescription className="text-green-600 dark:text-green-300">
            Você está conectado à {networkName}{walletInfo} e pode fazer staking de seus ativos.
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
};
