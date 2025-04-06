
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WalletProvider } from "./contexts/WalletContext";
import { WalletConnectionProvider } from "./contexts/WalletConnectionContext";
import { AppContent } from "./components/app/AppContent";
import { ThemeManager } from "./components/theme/ThemeManager";
import { applyThemeFromStorage } from "./utils/themeUtils";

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
        <WalletConnectionProvider>
          <WalletProvider>
            <ThemeManager />
            <AppContent />
          </WalletProvider>
        </WalletConnectionProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
