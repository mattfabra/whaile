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
      refetchOnReconnect: true,
      retry: 1,
      // Dados de mercado/posições mudam devagar: evita refetch em cascata
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      // Renderização otimista: mantém o dado anterior enquanto revalida
      placeholderData: (prev: unknown) => prev,
    },
  },
});

const App = () => {
  // Apply theme from storage on mount
  useEffect(() => {
    applyThemeFromStorage();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'whAileUserData') {
        applyThemeFromStorage();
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
