import React, { useEffect, useRef, useCallback } from 'react';
import { PrivyProvider } from '@privy-io/react-auth';
import { toSolanaWalletConnectors } from '@privy-io/react-auth/solana';
import { createSolanaRpc, createSolanaRpcSubscriptions } from '@solana/kit';
import { getSolanaRpcUrl } from '@/services/solana/rpc';

interface PrivyWrapperProps {
  children: React.ReactNode;
}

const solanaConnectors = toSolanaWalletConnectors({
  shouldAutoConnect: false,
});

/**
 * Aggressively cleans up ALL leftover Privy modal overlays/backdrops
 * that cause the black/blurred screen after closing the modal.
 */
const PrivyOverlayCleanup: React.FC = () => {
  const observerRef = useRef<MutationObserver | null>(null);
  const cleanupTimerRef = useRef<number | null>(null);

  const forceCleanup = useCallback(() => {
    // 1. Reset body styles that Privy may have set
    document.body.style.overflow = '';
    document.body.style.pointerEvents = '';
    document.body.style.position = '';
    document.body.style.width = '';
    document.body.style.top = '';
    document.documentElement.style.overflow = '';

    // 2. Hide (don't remove!) fixed/absolute overlays that block the screen
    //    Removing DOM nodes managed by React causes "removeChild" errors.
    const allElements = document.querySelectorAll('body > div, body > section');
    allElements.forEach((el) => {
      const htmlEl = el as HTMLElement;
      if (htmlEl.id === 'root') return;
      
      const style = window.getComputedStyle(htmlEl);
      const isOverlay = style.position === 'fixed' || style.position === 'absolute';
      const coversScreen = (
        (style.inset === '0px' || (style.top === '0px' && style.left === '0px')) &&
        (style.width === '100%' || style.width === '100vw' || 
         parseInt(style.width) >= window.innerWidth * 0.9)
      );
      const hasBackdrop = style.backdropFilter !== 'none' && style.backdropFilter !== '';
      const isBlack = style.backgroundColor.includes('rgba(0, 0, 0') || 
                      style.backgroundColor === 'rgb(0, 0, 0)';
      const isTransparentOverlay = style.backgroundColor.includes('rgba') && style.opacity !== '0';

      if (isOverlay && (coversScreen || hasBackdrop || isBlack || isTransparentOverlay)) {
        const hasActiveContent = htmlEl.querySelector('iframe[src*="privy"], form[class*="privy"]');
        if (!hasActiveContent) {
          // Hide instead of removing to avoid React DOM conflicts
          htmlEl.style.display = 'none';
          htmlEl.style.pointerEvents = 'none';
          htmlEl.style.opacity = '0';
          htmlEl.style.visibility = 'hidden';
        }
      }
    });

    // 3. Hide headlessui portal roots
    document.querySelectorAll('#headlessui-portal-root, [data-headlessui-portal]').forEach((el) => {
      if (!el.querySelector('iframe[src*="privy"]')) {
        (el as HTMLElement).style.display = 'none';
      }
    });

    // 4. Hide privy-specific containers that are empty
    document.querySelectorAll('[id*="privy"], [class*="privy"], [data-privy]').forEach((el) => {
      const htmlEl = el as HTMLElement;
      if (htmlEl.id === 'root') return;
      const style = window.getComputedStyle(htmlEl);
      if (style.position === 'fixed' || style.position === 'absolute') {
        const hasIframe = htmlEl.querySelector('iframe');
        if (!hasIframe || htmlEl.offsetHeight === 0) {
          htmlEl.style.display = 'none';
        }
      }
    });
  }, []);

  useEffect(() => {
    // Watch for DOM changes to detect when Privy modal closes
    observerRef.current = new MutationObserver((mutations) => {
      let shouldCleanup = false;

      for (const mutation of mutations) {
        // Check removed nodes for privy-related elements
        if (mutation.removedNodes.length > 0) {
          mutation.removedNodes.forEach((node) => {
            if (node instanceof HTMLElement) {
              // Só marcadores do Privy. O check anterior chamava
              // getComputedStyle a cada nó removido do app inteiro, forçando
              // recálculo de layout constante (origem de travadas).
              if (node.querySelector?.('iframe') ||
                  node.id?.includes('privy') ||
                  node.className?.toString().includes('privy') ||
                  node.getAttribute?.('data-privy') !== null) {
                shouldCleanup = true;
              }
            }
          });
        }

      }

      if (shouldCleanup) {
        // Clear previous timer to debounce
        if (cleanupTimerRef.current) {
          clearTimeout(cleanupTimerRef.current);
        }
        // Run cleanup at multiple intervals to catch delayed Privy cleanup
        cleanupTimerRef.current = window.setTimeout(forceCleanup, 150);
        setTimeout(forceCleanup, 500);
        setTimeout(forceCleanup, 1000);
      }
    });

    observerRef.current.observe(document.body, {
      childList: true,
      subtree: true,
    });

    // Atributos: observados APENAS no <body>. Antes eram observados em toda a
    // árvore, disparando a cada troca de classe (hover, animação) do app.
    const bodyAttrObserver = new MutationObserver(() => {
      if (cleanupTimerRef.current) clearTimeout(cleanupTimerRef.current);
      cleanupTimerRef.current = window.setTimeout(forceCleanup, 150);
    });
    bodyAttrObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['style', 'class'],
    });

    // Also listen for escape key as a backup trigger
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTimeout(forceCleanup, 200);
        setTimeout(forceCleanup, 600);
      }
    };
    document.addEventListener('keydown', handleEscape);

    // Periodic safety check every 2s — if no Privy iframe is visible but body is locked
    const safetyInterval = setInterval(() => {
      const hasPrivyIframe = document.querySelector('iframe[src*="privy"]');
      const bodyLocked = document.body.style.overflow === 'hidden' || 
                         document.body.style.pointerEvents === 'none';
      if (!hasPrivyIframe && bodyLocked) {
        forceCleanup();
      }
    }, 2000);

    return () => {
      observerRef.current?.disconnect();
      bodyAttrObserver.disconnect();
      document.removeEventListener('keydown', handleEscape);
      clearInterval(safetyInterval);
      if (cleanupTimerRef.current) clearTimeout(cleanupTimerRef.current);
    };
  }, [forceCleanup]);

  return null;
};

export const PrivyWrapper: React.FC<PrivyWrapperProps> = ({ children }) => {
  const appId = import.meta.env.VITE_PRIVY_APP_ID;
  // Sempre usa o RPC centralizado (proxy da edge function) como padrão.
  const rpcUrl = getSolanaRpcUrl();

  if (!appId) {
    console.warn('[PrivyWrapper] VITE_PRIVY_APP_ID not set, rendering without Privy');
    return <>{children}</>;
  }

  return (
    <PrivyProvider
      appId={appId}
      config={{
        loginMethods: ['email', 'google'],
        appearance: {
          theme: 'dark',
          accentColor: '#676FFF',
          walletChainType: 'solana-only',
        },
        externalWallets: {
          solana: {
            connectors: solanaConnectors,
          },
        },
        embeddedWallets: {
          solana: {
            createOnLogin: 'all-users',
          },
        },
        solana: {
          rpcs: {
            'solana:mainnet': {
              rpc: createSolanaRpc(rpcUrl) as any,
              rpcSubscriptions: createSolanaRpcSubscriptions(
                rpcUrl.replace('https://', 'wss://')
              ) as any,
            },
          },
        },
      }}
    >
      <PrivyOverlayCleanup />
      {children}
    </PrivyProvider>
  );
};
