import React, { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import ErrorBoundary from "@/components/ErrorBoundary";
import { RouteLogger } from "@/components/routing/RouteLogger";
import { AppRoutes } from "@/components/routing/AppRoutes";
import { applyThemeFromStorage } from "@/utils/themeUtils";
import { ThemeManager } from "@/components/theme/ThemeManager";
import { WelcomeModal } from "@/components/onboarding/WelcomeModal";
import { useEmailVerification } from "@/hooks/useEmailVerification";
import { AppHeader } from "@/components/layout/AppHeader";
import { TestnetBanner } from "@/components/layout/TestnetBanner";

export const AppContent = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Monitor email verification globally
  useEmailVerification();
  
  useEffect(() => {
    // Apply theme on mount
    applyThemeFromStorage();
    console.log("Theme applied from storage");
    console.log("Current URL on mount:", window.location.href);
    console.log("Pathname on mount:", window.location.pathname);
    console.log("Application protocol:", window.location.protocol);
    console.log("Application is in iframe:", window.self !== window.top);
    
    // Handle empty content
    if (document.body.children.length <= 1 || document.body.innerHTML.trim() === '') {
      console.log("Empty body detected, forcing re-render");
      window.location.href = '/';
    }
    
    // Removed automatic redirect logic to prevent users being kicked out of pages like /auth
  }, [navigate, location]);

  return (
    <ErrorBoundary>
      <ThemeManager />
      <RouteLogger />
      <WelcomeModal />
      <div className="flex min-h-screen flex-col">
        <AppHeader />
        <div className="container mx-auto px-4 py-4">
          <TestnetBanner />
        </div>
        <AppRoutes />
      </div>
      <Toaster />
      <Sonner />
    </ErrorBoundary>
  );
};
