import React from 'react';
import { UnifiedWalletProvider } from '@/contexts/UnifiedWalletContext';
import { usePrivyWallet } from '@/contexts/PrivyWalletContext';

export const UnifiedWalletBridge: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    address: privyAddress,
    signer: privySigner,
    isAuthenticated,
    chainId: privyChainId,
    externalAddress,
    externalSigner,
    isExternalConnected,
    externalChainId,
  } = usePrivyWallet();

  return (
    <UnifiedWalletProvider
      externalAccount={externalAddress}
      externalSigner={externalSigner}
      isExternalConnected={isExternalConnected}
      externalChainId={externalChainId}
      privyAddress={privyAddress}
      privySigner={privySigner}
      isPrivyConnected={isAuthenticated && !!privyAddress}
      privyChainId={privyChainId}
    >
      {children}
    </UnifiedWalletProvider>
  );
};
