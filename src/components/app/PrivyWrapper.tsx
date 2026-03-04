import React from 'react';
import { PrivyProvider } from '@privy-io/react-auth';
import { PrivyWalletProvider } from '@/contexts/PrivyWalletContext';

interface PrivyWrapperProps {
  children: React.ReactNode;
}

const PrivyWrapper: React.FC<PrivyWrapperProps> = ({ children }) => {
  const privyAppId = import.meta.env.VITE_PRIVY_APP_ID || 'cmm7zruuz008g0clam5tkbnie';

  if (!privyAppId) {
    console.warn('[PrivyWrapper] Missing Privy App ID, running in fallback mode');
    return <PrivyWalletProvider>{children}</PrivyWalletProvider>;
  }

  return (
    <PrivyErrorBoundary fallback={<PrivyWalletProvider>{children}</PrivyWalletProvider>}>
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
        <PrivyWalletProvider>{children}</PrivyWalletProvider>
      </PrivyProvider>
    </PrivyErrorBoundary>
  );
};

class PrivyErrorBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; fallback: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.warn('[PrivyErrorBoundary] Privy crashed, falling back:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export default PrivyWrapper;

