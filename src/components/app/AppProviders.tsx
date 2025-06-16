
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { WalletConnectionProvider } from '@/contexts/WalletConnectionContext';
import { WalletProvider } from '@/contexts/WalletContext';
import { StakingProvider } from '@/contexts/StakingContext';
import { InsuranceProvider } from '@/contexts/insurance/InsuranceProvider';

interface AppProvidersProps {
  children: React.ReactNode;
}

export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => {
  return (
    <BrowserRouter>
      <WalletConnectionProvider>
        <WalletProvider>
          <StakingProvider>
            <InsuranceProvider>
              {children}
            </InsuranceProvider>
          </StakingProvider>
        </WalletProvider>
      </WalletConnectionProvider>
    </BrowserRouter>
  );
};
