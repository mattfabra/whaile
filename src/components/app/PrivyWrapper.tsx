import React, { useEffect, useRef } from 'react';
import { PrivyProvider } from '@privy-io/react-auth';

interface PrivyWrapperProps {
  children: React.ReactNode;
}

/**
 * Cleans up any leftover Privy modal overlays/backdrops that may remain
 * after the modal is closed, preventing the "blurred screen" issue.
 */
const PrivyOverlayCleanup: React.FC = () => {
  const observerRef = useRef<MutationObserver | null>(null);

  useEffect(() => {
    const cleanup = () => {
      // Remove any orphaned Privy iframe overlays or backdrop elements
      const privyOverlays = document.querySelectorAll(
        '[id*="privy"], [class*="privy"], [data-privy]'
      );
      
      privyOverlays.forEach((el) => {
        const htmlEl = el as HTMLElement;
        const style = window.getComputedStyle(htmlEl);
        // If it's a fixed/absolute overlay with backdrop-filter or high opacity background
        if (
          (style.position === 'fixed' || style.position === 'absolute') &&
          (style.backdropFilter !== 'none' || 
           style.opacity !== '1' ||
           style.backgroundColor.includes('rgba'))
        ) {
          // Check if the Privy modal content is actually gone
          const hasVisibleContent = htmlEl.querySelector('iframe, form, input, button');
          if (!hasVisibleContent) {
            htmlEl.remove();
          }
        }
      });

      // Also clean any stray backdrop-filter on body
      if (document.body.style.overflow === 'hidden') {
        // Check if any Privy modal is actually open
        const activePrivyModal = document.querySelector('#privy-modal-content, [data-privy-dialog]');
        if (!activePrivyModal) {
          document.body.style.overflow = '';
          document.body.style.pointerEvents = '';
        }
      }
    };

    // Watch for DOM changes to detect when Privy modal closes
    observerRef.current = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.removedNodes.length > 0) {
          // Delay cleanup to let Privy finish its own cleanup first
          setTimeout(cleanup, 100);
          break;
        }
      }
    });

    observerRef.current.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      observerRef.current?.disconnect();
    };
  }, []);

  return null;
};

export const PrivyWrapper: React.FC<PrivyWrapperProps> = ({ children }) => {
  const appId = import.meta.env.VITE_PRIVY_APP_ID;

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
        },
        embeddedWallets: {
          solana: {
            createOnLogin: 'all-users',
          },
        },
      }}
    >
      <PrivyOverlayCleanup />
      {children}
    </PrivyProvider>
  );
};
