
import React from 'react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { Info, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { stakingConfig } from './config';
import { Button } from '../ui/button';
import { useBlockchainStaking } from './hooks/useBlockchainStaking';

export const StakingNetworkAlert: React.FC = () => {
  const { isConnected, chainId, connect } = useWalletConnection();
  const { isTestNetwork, getCurrentNetworkName } = useBlockchainStaking();
  
  console.log("ChainId no StakingNetworkAlert:", chainId);
  console.log("Redes suportadas:", stakingConfig.supportedNetworks.map(n => n.id));
  console.log("Redes de teste suportadas:", stakingConfig.testNetworks.map(n => n.id));
  
  // Se não estiver conectado, mostrar alerta de modo de demonstração
  if (!isConnected) {
    return (
      <Alert variant="default" className="mb-4 bg-amber-50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-800">
        <div className="flex items-start gap-2">
          <Info className="h-5 w-5 text-amber-500 mt-0.5" />
          <div className="flex-1">
            <AlertTitle className="text-amber-700 dark:text-amber-400">
              Modo de Demonstração Ativo
            </AlertTitle>
            <AlertDescription className="text-amber-600 dark:text-amber-300">
              Você está usando o recurso de staking em modo de demonstração. Conecte sua carteira para interagir com redes blockchain reais ou de teste.
            </AlertDescription>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={connect} 
              className="mt-2 bg-amber-100 border-amber-300 hover:bg-amber-200 dark:bg-amber-900/30 dark:border-amber-700 dark:hover:bg-amber-800/40 text-amber-800 dark:text-amber-300"
            >
              Conectar Carteira
            </Button>
          </div>
        </div>
      </Alert>
    );
  }

  // Verificar se está conectado a uma rede suportada
  const isMainnetSupported = stakingConfig.supportedNetworks.some(network => network.id === chainId);
  const isTestnetSupported = stakingConfig.testNetworks.some(network => network.id === chainId);
  const isNetworkSupported = isMainnetSupported || isTestnetSupported;
  
  console.log("isMainnetSupported:", isMainnetSupported);
  console.log("isTestnetSupported:", isTestnetSupported);
  console.log("isNetworkSupported:", isNetworkSupported);
  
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
  return (
    <Alert variant="default" className="mb-4 bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800">
      <div className="flex items-start gap-2">
        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
        <div>
          <AlertTitle className="text-green-700 dark:text-green-400">
            Rede Blockchain Conectada
          </AlertTitle>
          <AlertDescription className="text-green-600 dark:text-green-300">
            Você está conectado à {stakingConfig.supportedNetworks.find(n => n.id === chainId)?.name || "rede principal"} e pode fazer staking de seus ativos.
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
};
