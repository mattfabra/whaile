import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { PrivyWrapper } from '@/components/app/PrivyWrapper';
import { UnifiedWalletProvider } from '@/contexts/UnifiedWalletContext';
import { NetworkProvider } from '@/contexts/NetworkContext';
import { TransactionProvider } from '@/contexts/TransactionContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { WalletProvider } from '@/contexts/WalletContext';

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
            <PrivyWrapper>
              <UnifiedWalletProvider>
                <TransactionProvider>
                  <AuthProvider>
                    <WalletProvider>
                      <InsuranceProvider>
                        {children}
                      </InsuranceProvider>
                    </WalletProvider>
                  </AuthProvider>
                </TransactionProvider>
              </UnifiedWalletProvider>
            </PrivyWrapper>
          </NotificationsProvider>
        </NetworkProvider>
      </MobileProvider>
    </BrowserRouter>
  );
};
