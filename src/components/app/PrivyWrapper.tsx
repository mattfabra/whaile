import React from 'react';
import { PrivyProvider } from '@privy-io/react-auth';

interface PrivyWrapperProps {
  children: React.ReactNode;
}

export const PrivyWrapper: React.FC<PrivyWrapperProps> = ({ children }) => {
  const appId = import.meta.env.VITE_PRIVY_APP_ID;

  if (!appId) {
    console.warn('[PrivyWrapper] VITE_PRIVY_APP_ID not set, rendering without Privy');
    return <>{children}</>;
  }

  return (
    <PrivyProvider
      appId={appId}
      config={{
        loginMethods: ['email', 'google'],
        appearance: {
          theme: 'dark',
          accentColor: '#676FFF',
        },
        embeddedWallets: {
          solana: {
            createOnLogin: 'all-users',
          },
        },
        walletChainType: 'solana-only',
      }}
    >
      {children}
    </PrivyProvider>
  );
};
