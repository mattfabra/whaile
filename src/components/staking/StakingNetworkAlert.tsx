
import React from 'react';
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { Info } from 'lucide-react';

export const StakingNetworkAlert: React.FC = () => {
  const { isConnected, chainId } = useWalletConnection();
  
  // Se não estiver conectado, mostrar alerta de modo de demonstração
  if (!isConnected) {
    return (
      <Alert variant="default" className="mb-4 bg-amber-50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-800">
        <div className="flex items-start gap-2">
          <Info className="h-5 w-5 text-amber-500 mt-0.5" />
          <div>
            <AlertTitle className="text-amber-700 dark:text-amber-400">
              Demo Mode Active
            </AlertTitle>
            <AlertDescription className="text-amber-600 dark:text-amber-300">
              You're using the staking feature in demonstration mode. Connect your wallet to interact with real blockchain networks.
            </AlertDescription>
          </div>
        </div>
      </Alert>
    );
  }

  // Verificar se está na rede correta (exemplo: se Ethereum mainnet é chainId 1)
  if (chainId !== 1) {
    return (
      <Alert variant="destructive" className="mb-4">
        <div className="flex items-start gap-2">
          <Info className="h-5 w-5 mt-0.5" />
          <div>
            <AlertTitle>
              Unsupported Network
            </AlertTitle>
            <AlertDescription>
              Please switch to Ethereum Mainnet to use staking features.
            </AlertDescription>
          </div>
        </div>
      </Alert>
    );
  }

  return null;
};
