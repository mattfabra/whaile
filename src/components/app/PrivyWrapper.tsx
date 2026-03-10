import React, { useEffect, useRef, useCallback } from 'react';
import { PrivyProvider } from '@privy-io/react-auth';

interface PrivyWrapperProps {
  children: React.ReactNode;
}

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

    // 2. Remove all fixed/absolute overlays that block the screen
    //    Privy injects generic divs (not always with "privy" in attributes)
    const allElements = document.querySelectorAll('body > div, body > section');
    allElements.forEach((el) => {
      const htmlEl = el as HTMLElement;
      // Skip our React root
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
        // Check if it has actual interactive Privy content
        const hasActiveContent = htmlEl.querySelector('iframe[src*="privy"], form[class*="privy"]');
        if (!hasActiveContent) {
          console.log('[PrivyCleanup] Removing orphaned overlay:', htmlEl.tagName, htmlEl.id, htmlEl.className);
          htmlEl.remove();
        }
      }
    });

    // 3. Remove headlessui portal roots (used by Privy's dialog system)
    document.querySelectorAll('#headlessui-portal-root, [data-headlessui-portal]').forEach((el) => {
      if (!el.querySelector('iframe[src*="privy"]')) {
        el.remove();
      }
    });

    // 4. Remove any privy-specific containers that are empty
    document.querySelectorAll('[id*="privy"], [class*="privy"], [data-privy]').forEach((el) => {
      const htmlEl = el as HTMLElement;
      if (htmlEl.id === 'root') return;
      const style = window.getComputedStyle(htmlEl);
      if (style.position === 'fixed' || style.position === 'absolute') {
        const hasIframe = htmlEl.querySelector('iframe');
        if (!hasIframe || htmlEl.offsetHeight === 0) {
          htmlEl.remove();
        }
      }
    });

    // 5. Remove any stale style tags that Privy injected for backdrop
    document.querySelectorAll('style').forEach((styleEl) => {
      if (styleEl.textContent?.includes('pointer-events: none') && 
          styleEl.textContent?.includes('body')) {
        // Don't remove if a Privy modal is actually open
        const activeModal = document.querySelector('iframe[src*="privy"]');
        if (!activeModal) {
          styleEl.remove();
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
              if (node.querySelector?.('iframe') || 
                  node.id?.includes('privy') ||
                  node.className?.toString().includes('privy') ||
                  node.getAttribute?.('data-privy') !== null) {
                shouldCleanup = true;
              }
              // Also trigger on any fixed overlay removal
              const style = node instanceof HTMLElement ? window.getComputedStyle(node) : null;
              if (style?.position === 'fixed') {
                shouldCleanup = true;
              }
            }
          });
        }

        // Check for attribute changes on body (overflow, style changes)
        if (mutation.type === 'attributes' && mutation.target === document.body) {
          shouldCleanup = true;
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
      document.removeEventListener('keydown', handleEscape);
      clearInterval(safetyInterval);
      if (cleanupTimerRef.current) clearTimeout(cleanupTimerRef.current);
    };
  }, [forceCleanup]);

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
