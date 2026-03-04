import React, { useState, useEffect } from 'react';
import { PrivyProvider } from '@privy-io/react-auth';
import { PrivyWalletProvider } from '@/contexts/PrivyWalletContext';

interface PrivyWrapperProps {
  children: React.ReactNode;
}

// Detect if running inside an iframe (Lovable preview, extensions, etc.)
const isInIframe = (): boolean => {
  try {
    return window.self !== window.top;
  } catch {
    return true; // cross-origin iframe
  }
};

const PrivyWrapper: React.FC<PrivyWrapperProps> = ({ children }) => {
  const privyAppId = import.meta.env.VITE_PRIVY_APP_ID || 'cmm7zruuz008g0clam5tkbnie';
  const [privyFailed, setPrivyFailed] = useState(false);
  const inIframe = isInIframe();

  // Listen for Privy iframe load failures and recover gracefully
  useEffect(() => {
    const handlePrivyError = (event: ErrorEvent) => {
      if (
        event.message?.includes('Frame ancestor') ||
        event.message?.includes('cross-origin') ||
        event.message?.includes('Importing a module script failed')
      ) {
        console.warn('[PrivyWrapper] Privy iframe blocked, running in degraded mode');
        setPrivyFailed(true);
      }
    };
    window.addEventListener('error', handlePrivyError);
    return () => window.removeEventListener('error', handlePrivyError);
  }, []);

  // If no app ID or Privy failed, render children without Privy
  if (!privyAppId || privyFailed) {
    console.log('[PrivyWrapper] Running without Privy (no appId or iframe blocked)');
    return (
      <PrivyWalletProvider>
        {children}
      </PrivyWalletProvider>
    );
  }

  return (
    <PrivyErrorBoundary fallback={
      <PrivyWalletProvider>{children}</PrivyWalletProvider>
    }>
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
    </PrivyErrorBoundary>
  );
};

// Error boundary specifically for Privy initialization failures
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
