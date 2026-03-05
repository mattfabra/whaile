
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { PrivyWrapper } from '@/components/app/PrivyWrapper';
import { PrivyWalletProvider } from '@/contexts/PrivyWalletContext';
import { NetworkProvider } from '@/contexts/NetworkContext';
import { WalletConnectionProvider } from '@/contexts/WalletConnectionContext';
import { UnifiedWalletBridge } from '@/components/app/UnifiedWalletBridge';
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
      <PrivyWrapper>
        <MobileProvider>
          <NetworkProvider>
            <NotificationsProvider>
              <WalletConnectionProvider>
                {(externalAccount, externalSigner, isExternalConnected, externalChainId) => (
                  <PrivyWalletProvider>
                    <UnifiedWalletBridge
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
                    </UnifiedWalletBridge>
                  </PrivyWalletProvider>
                )}
              </WalletConnectionProvider>
            </NotificationsProvider>
          </NetworkProvider>
        </MobileProvider>
      </PrivyWrapper>
    </BrowserRouter>
  );
};
