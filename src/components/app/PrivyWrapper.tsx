import React from 'react';
import { PrivyProvider } from '@privy-io/react-auth';
import { PrivyWalletProvider } from '@/contexts/PrivyWalletContext';

interface PrivyWrapperProps {
  children: React.ReactNode;
}

const PrivyWrapper: React.FC<PrivyWrapperProps> = ({ children }) => {
  const privyAppId = import.meta.env.VITE_PRIVY_APP_ID;

  return (
    <PrivyProvider
      appId={privyAppId}
      config={{
        embeddedWallets: {
          ethereum: {
            createOnLogin: 'all-users',
          },
        },
        loginMethods: ['email', 'google'],
        appearance: {
          theme: 'dark',
          logo: '/whaile-logo.png',
          showWalletLoginFirst: false,
        },
      }}
    >
      <PrivyWalletProvider>
        {children}
      </PrivyWalletProvider>
    </PrivyProvider>
  );
};

export default PrivyWrapper;
