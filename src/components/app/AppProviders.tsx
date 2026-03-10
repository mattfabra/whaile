import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { PrivyWrapper } from '@/components/app/PrivyWrapper';
import { UnifiedWalletProviderInner } from '@/contexts/UnifiedWalletContext';
import { NetworkProvider } from '@/contexts/NetworkContext';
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
            <UnifiedWalletProvider>
              <TransactionProvider>
                <AuthProvider>
                  <WalletProvider>
                    <StakingProvider>
                      <InsuranceProvider>
                        <PrivyWrapper>
                          <UnifiedWalletProviderInner>
                            {children}
                          </UnifiedWalletProviderInner>
                        </PrivyWrapper>
                      </InsuranceProvider>
                    </StakingProvider>
                  </WalletProvider>
                </AuthProvider>
              </TransactionProvider>
            </UnifiedWalletProvider>
          </NotificationsProvider>
        </NetworkProvider>
      </MobileProvider>
    </BrowserRouter>
  );
};
