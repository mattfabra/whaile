import React, { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import ErrorBoundary from "@/components/ErrorBoundary";
import { RouteLogger } from "@/components/routing/RouteLogger";
import { LazyRoutes } from "@/components/routing/LazyRoutes";
import { applyThemeFromStorage } from "@/utils/themeUtils";
import { ThemeManager } from "@/components/theme/ThemeManager";

import { TestnetBanner } from "@/components/layout/TestnetBanner";
import { NotificationListeners } from "@/components/app/NotificationListeners";
import { AlfredVoiceMode } from "@/components/alfred/AlfredVoiceMode";
import { AlfredFloatingWidget } from "@/components/alfred/AlfredFloatingWidget";
import { WithdrawFundsListener } from "@/components/offramp/WithdrawFundsListener";
import { AlfredSnapshotPublisher } from "@/components/alfred/AlfredSnapshotPublisher";
import { AccountSync } from "@/components/app/AccountSync";
import { WalletProofSigner } from "@/components/app/WalletProofSigner";
import { PortraitGuard } from "@/components/app/PortraitGuard";
import { useLanguage } from "@/contexts/LanguageContext";
import { APP_SHELL_SCROLL_ID, resetAppScrollTop } from "@/lib/layout/appShellScroll";

export const AppContent = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { locale } = useLanguage();
  
  useEffect(() => {
    // Apply theme on mount
    applyThemeFromStorage();
    console.log("Theme applied from storage");
    console.log("Current URL on mount:", window.location.href);
    console.log("Pathname on mount:", window.location.pathname);
    console.log("Application protocol:", window.location.protocol);
    console.log("Application is in iframe:", window.self !== window.top);
    
    // Empty body detection removed — was causing infinite reload loops in production
    
    // Removed automatic redirect logic to prevent users being kicked out of pages like /auth
  }, [navigate, location]);

  useEffect(() => {
    resetAppScrollTop();
  }, [location.pathname]);

  return (
    <ErrorBoundary>
      <PortraitGuard />
      <ThemeManager />
      <RouteLogger />
      
      <NotificationListeners />
      <AlfredSnapshotPublisher />
      <WalletProofSigner />
      <AccountSync />
      {/* Mobile: document stays locked; this shell scrolls so Safari chrome does not collapse. */}
      <div className="app-shell">
        <div id={APP_SHELL_SCROLL_ID} className="app-shell-scroll">
          <div className={`container mx-auto px-4 ${location.pathname === '/' || location.pathname === '/index' ? 'py-0' : 'py-4'}`}>
            <TestnetBanner />
          </div>
          {/* Remount route tree on language change so static PT copy cannot linger. */}
          <LazyRoutes key={locale} />
        </div>
        <AlfredVoiceMode key={`voice-${locale}`} />
        <AlfredFloatingWidget />
        <WithdrawFundsListener />
        <Toaster />
        <Sonner />
      </div>
    </ErrorBoundary>
  );
};
