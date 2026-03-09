import React from 'react';
import { UnifiedWalletProvider } from '@/contexts/UnifiedWalletContext';
import { usePrivyWallet } from '@/contexts/PrivyWalletContext';

export const UnifiedWalletBridge: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    address: privyAddress,
    isAuthenticated,
    chainId: privyChainId,
    externalAddress,
    isExternalConnected,
    externalChainId,
  } = usePrivyWallet();

  return (
    <UnifiedWalletProvider
      externalAccount={externalAddress}
      isExternalConnected={isExternalConnected}
      externalChainId={externalChainId}
      privyAddress={privyAddress}
      isPrivyConnected={isAuthenticated && !!privyAddress}
      privyChainId={privyChainId}
    >
      {children}
    </UnifiedWalletProvider>
  );
};
