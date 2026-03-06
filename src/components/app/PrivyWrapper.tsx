import React from 'react';
import { PrivyProvider } from '@privy-io/react-auth';

const PRIVY_APP_ID = 'cmme0uzjx001b0cgt2hcb023n';

interface PrivyWrapperProps {
  children: React.ReactNode;
}

export const PrivyWrapper: React.FC<PrivyWrapperProps> = ({ children }) => {
  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      config={{
        loginMethods: ['email', 'google', 'wallet'],
        appearance: {
          theme: 'dark',
          accentColor: '#3b82f6',
          logo: undefined,
          walletList: ['metamask', 'phantom', 'rainbow', 'coinbase_wallet', 'detected_wallets'],
        },
        embeddedWallets: {
          ethereum: {
            createOnLogin: 'users-without-wallets',
          },
        },
        externalWallets: {
          coinbaseWallet: {
            connectionOptions: 'smartWalletOnly',
          },
        },
      }}
    >
      {children}
    </PrivyProvider>
  );
};
