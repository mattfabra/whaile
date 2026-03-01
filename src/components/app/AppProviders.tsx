
import React, { Suspense, lazy } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { NetworkProvider } from '@/contexts/NetworkContext';
import { WalletConnectionProvider } from '@/contexts/WalletConnectionContext';
import { UnifiedWalletProvider } from '@/contexts/UnifiedWalletContext';
import { TransactionProvider } from '@/contexts/TransactionContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { WalletProvider } from '@/contexts/WalletContext';
import { StakingProvider } from '@/contexts/StakingContext';
import { InsuranceProvider } from '@/contexts/insurance/InsuranceProvider';
import { MobileProvider } from '@/contexts/MobileContext';
import { NotificationsProvider } from '@/contexts/NotificationsContext';

// Lazy-load Privy to avoid Vite bundling timeout
const PrivyWrapper = lazy(() => import('@/components/app/PrivyWrapper'));

interface AppProvidersProps {
  children: React.ReactNode;
}

const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center space-y-2">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
      <p className="text-sm text-muted-foreground">Carregando WhAiLe...</p>
    </div>
  </div>
);

export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingFallback />}>
        <PrivyWrapper>
          <MobileProvider>
            <NetworkProvider>
              <NotificationsProvider>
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
              </NotificationsProvider>
            </NetworkProvider>
          </MobileProvider>
        </PrivyWrapper>
      </Suspense>
    </BrowserRouter>
  );
};
