
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { NetworkProvider } from '@/contexts/NetworkContext';
import { LocalWalletProvider } from '@/contexts/LocalWalletContext';
import { WalletConnectionProvider } from '@/contexts/WalletConnectionContext';
import { UnifiedWalletProvider } from '@/contexts/UnifiedWalletContext';
import { TransactionProvider } from '@/contexts/TransactionContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { WalletProvider } from '@/contexts/WalletContext';
import { StakingProvider } from '@/contexts/StakingContext';
import { InsuranceProvider } from '@/contexts/insurance/InsuranceProvider';
import { MobileProvider } from '@/contexts/MobileContext';
import { NotificationsProvider } from '@/contexts/NotificationsContext';

interface AppProvidersProps {
  children: React.ReactNode;
}

export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => {
  return (
    <BrowserRouter>
      <MobileProvider>
        <NetworkProvider>
          <NotificationsProvider>
            <LocalWalletProvider>
              <WalletConnectionProvider>
                {(externalAccount, externalSigner, isExternalConnected, externalChainId) => (
                  <UnifiedWalletProvider
                    externalAccount={externalAccount}
                    externalSigner={externalSigner}
                    isExternalConnected={isExternalConnected}
                    externalChainId={externalChainId}
                  >
                    <TransactionProvider>
                      <AuthProvider>
                        <WalletProvider>
                          <StakingProvider>
                            <InsuranceProvider>
                              {children}
                            </InsuranceProvider>
                          </StakingProvider>
                        </WalletProvider>
                      </AuthProvider>
                    </TransactionProvider>
                  </UnifiedWalletProvider>
                )}
              </WalletConnectionProvider>
            </LocalWalletProvider>
          </NotificationsProvider>
        </NetworkProvider>
      </MobileProvider>
    </BrowserRouter>
  );
};
