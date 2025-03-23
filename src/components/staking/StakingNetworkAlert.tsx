
import React from 'react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { Info, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { stakingConfig } from './config';
import { Button } from '../ui/button';

export const StakingNetworkAlert: React.FC = () => {
  const { isConnected, chainId, connect } = useWalletConnection();
  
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
              Você está usando o recurso de staking em modo de demonstração. Conecte sua carteira para interagir com redes blockchain reais.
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
  const isNetworkSupported = stakingConfig.supportedNetworks.some(network => network.id === chainId);
  
  if (!isNetworkSupported) {
    // Encontrar redes suportadas para sugerir
    const supportedNetworkNames = stakingConfig.supportedNetworks.map(n => n.name).join(', ');
    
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

  // Se estiver tudo ok, mostrar confirmação
  return (
    <Alert variant="default" className="mb-4 bg-green-50 border-green-200 dark:bg-green-950/20 dark:border-green-800">
      <div className="flex items-start gap-2">
        <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5" />
        <div>
          <AlertTitle className="text-green-700 dark:text-green-400">
            Rede Blockchain Conectada
          </AlertTitle>
          <AlertDescription className="text-green-600 dark:text-green-300">
            Você está conectado à {stakingConfig.supportedNetworks.find(n => n.id === chainId)?.name} e pode fazer staking de seus ativos.
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
};
