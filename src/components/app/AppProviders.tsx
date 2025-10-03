
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { LocalWalletProvider } from '@/contexts/LocalWalletContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { WalletProvider } from '@/contexts/WalletContext';
import { StakingProvider } from '@/contexts/StakingContext';
import { InsuranceProvider } from '@/contexts/insurance/InsuranceProvider';
import { MobileProvider } from '@/contexts/MobileContext';

interface AppProvidersProps {
  children: React.ReactNode;
}

export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => {
  return (
    <BrowserRouter>
      <MobileProvider>
        <LocalWalletProvider>
          <AuthProvider>
            <WalletProvider>
              <StakingProvider>
                <InsuranceProvider>
                  {children}
                </InsuranceProvider>
              </StakingProvider>
            </WalletProvider>
          </AuthProvider>
        </LocalWalletProvider>
      </MobileProvider>
    </BrowserRouter>
  );
};
