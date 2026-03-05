import React from 'react';
import { UnifiedWalletProvider } from '@/contexts/UnifiedWalletContext';
import { usePrivyWallet } from '@/contexts/PrivyWalletContext';
import { ethers } from 'ethers';

interface UnifiedWalletBridgeProps {
  children: React.ReactNode;
  externalAccount: string | null;
  externalSigner: ethers.JsonRpcSigner | null;
  isExternalConnected: boolean;
  externalChainId: number | null;
}

export const UnifiedWalletBridge: React.FC<UnifiedWalletBridgeProps> = ({
  children,
  externalAccount,
  externalSigner,
  isExternalConnected,
  externalChainId,
}) => {
  const { address: privyAddress, signer: privySigner, isAuthenticated, chainId: privyChainId } = usePrivyWallet();

  return (
    <UnifiedWalletProvider
      externalAccount={externalAccount}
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
