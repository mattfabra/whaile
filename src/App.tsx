import React, { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProviders } from "./components/app/AppProviders";
import { AppContent } from "./components/app/AppContent";
import { applyThemeFromStorage } from "./utils/themeUtils";

// Create QueryClient outside of component to avoid recreation on each render
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30000
    },
  },
});

const App = () => {
  console.log("App component initializing");
  console.log("Window location:", window.location.href);
  console.log("User agent:", navigator.userAgent);
  
  // Apply theme from storage on mount
  useEffect(() => {
    applyThemeFromStorage();
    
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'whAileUserData') {
        applyThemeFromStorage();
        console.log("Theme reapplied due to storage change");
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);
  
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppProviders>
          <AppContent />
        </AppProviders>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
