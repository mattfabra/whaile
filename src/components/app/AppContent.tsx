
import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import ErrorBoundary from "@/components/ErrorBoundary";
import { RouteLogger } from "@/components/routing/RouteLogger";
import { AppRoutes } from "@/components/routing/AppRoutes";
import { applyThemeFromStorage } from "@/utils/themeUtils";
import { ThemeManager } from "@/components/theme/ThemeManager";
import { WelcomeModal } from "@/components/onboarding/WelcomeModal";

export const AppContent = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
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
    
    // Handle not found pages
    const isNotFoundPage = window.location.pathname === "*" || 
                          window.location.pathname.includes("404");
    
    if (!isNotFoundPage) {
      // Check for main content after short delay
      const timer = setTimeout(() => {
        const mainContent = document.querySelector('main');
        if (mainContent && mainContent.children.length > 0) {
          console.log("Main content loaded successfully");
        } else if (location.pathname !== "/") {
          console.log("No main content detected, likely a routing issue");
          navigate("/", { replace: true });
        }
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [navigate, location]);

  return (
    <ErrorBoundary>
      <ThemeManager />
      <RouteLogger />
      <WelcomeModal />
      <AppRoutes />
      <Toaster />
      <Sonner />
    </ErrorBoundary>
  );
};
