import React, { useState, useEffect } from 'react';
import { PrivyWalletProvider } from '@/contexts/PrivyWalletContext';

interface PrivyWrapperProps {
  children: React.ReactNode;
}

const PRIVY_APP_ID = import.meta.env.VITE_PRIVY_APP_ID || 'cmm7zruuz008g0clam5tkbnie';

/**
 * PrivyWrapper — Loads the Privy SDK dynamically to avoid bundle issues.
 * Falls back gracefully if the SDK crashes (e.g., iframe CSP restrictions).
 */
const PrivyWrapper: React.FC<PrivyWrapperProps> = ({ children }) => {
  const [PrivyModule, setPrivyModule] = useState<any>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    
    const loadPrivy = async () => {
      try {
        const mod = await import('@privy-io/react-auth');
        if (!cancelled) {
          setPrivyModule(mod);
          console.log('[PrivyWrapper] Privy SDK loaded successfully');
        }
      } catch (error) {
        console.warn('[PrivyWrapper] Failed to load Privy SDK:', error);
        if (!cancelled) setLoadFailed(true);
      }
    };

    loadPrivy();
    return () => { cancelled = true; };
  }, []);

  // Still loading
  if (!PrivyModule && !loadFailed) {
    return <PrivyWalletProvider privySdkReady={false}>{children}</PrivyWalletProvider>;
  }

  // Load failed — use fallback
  if (loadFailed || !PrivyModule) {
    return <PrivyWalletProvider privySdkReady={false}>{children}</PrivyWalletProvider>;
  }

  const { PrivyProvider } = PrivyModule;

  return (
    <PrivyErrorBoundary fallback={<PrivyWalletProvider privySdkReady={false}>{children}</PrivyWalletProvider>}>
      <PrivyProvider
        appId={PRIVY_APP_ID}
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
        <PrivyWalletProvider privySdkReady={true}>{children}</PrivyWalletProvider>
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
    console.warn('[PrivyErrorBoundary] Privy crashed, using fallback:', error.message);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export default PrivyWrapper;
