
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import BlockchainInsurance from "./pages/BlockchainInsurance";
import P2PInsurance from "./pages/P2PInsurance";
import CryptoPurchase from "./pages/CryptoPurchase";
import DepositPage from "./pages/Deposit";
import EducationPage from "./pages/Education";
import Community from "./pages/Community";
import InsuranceDashboard from "./pages/InsuranceDashboard";
import FullCoveragePack from "./pages/FullCoveragePack";
import Staking from "./pages/Staking";
import DEXPage from "./pages/DEX";
import { WalletProvider } from "./contexts/WalletContext";
import { WalletConnectionProvider } from "./contexts/WalletConnectionContext";
import { useEffect } from "react";
import ErrorBoundary from "./components/ErrorBoundary";

const applyThemeFromStorage = () => {
  try {
    const savedData = localStorage.getItem('whAileUserData');
    if (savedData) {
      const userData = JSON.parse(savedData);
      
      if (userData.theme === "light") {
        document.documentElement.classList.remove("dark");
        document.documentElement.style.removeProperty('--primary');
        document.documentElement.style.removeProperty('--accent');
        document.documentElement.style.removeProperty('--ring');
      } else if (userData.theme === "dark") {
        document.documentElement.classList.add("dark");
        document.documentElement.style.removeProperty('--primary');
        document.documentElement.style.removeProperty('--accent');
        document.documentElement.style.removeProperty('--ring');
      } else if (userData.theme === "system") {
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        if (prefersDark) {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
        document.documentElement.style.removeProperty('--primary');
        document.documentElement.style.removeProperty('--accent');
        document.documentElement.style.removeProperty('--ring');
      } else if (userData.theme === "custom") {
        document.documentElement.style.setProperty('--primary', userData.customThemeColor);
        document.documentElement.style.setProperty('--accent', userData.customThemeColor);
        document.documentElement.style.setProperty('--ring', userData.customThemeColor);
      }
      
      if (!userData.enableAnimations) {
        document.documentElement.classList.add("reduce-motion");
      } else {
        document.documentElement.classList.remove("reduce-motion");
      }
    }
  } catch (error) {
    console.error("Error applying theme from storage:", error);
  }
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30000
    },
  },
});

const AppContent = () => {
  useEffect(() => {
    applyThemeFromStorage();
    console.log("Theme applied from storage");
  }, []);

  return (
    <BrowserRouter>
      <TooltipProvider>
        <WalletConnectionProvider>
          <WalletProvider>
            <ErrorBoundary>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/blockchain-insurance" element={<BlockchainInsurance />} />
                <Route path="/p2p-insurance" element={<P2PInsurance />} />
                <Route path="/insurance-dashboard" element={<InsuranceDashboard />} />
                <Route path="/full-coverage-pack" element={<FullCoveragePack />} />
                <Route path="/buy/:symbol" element={<CryptoPurchase />} />
                <Route path="/deposit" element={<DepositPage />} />
                <Route path="/education" element={<EducationPage />} />
                <Route path="/community" element={<Community />} />
                <Route path="/staking" element={<Staking />} />
                <Route path="/dex" element={<DEXPage />} />
                <Route path="/404" element={<NotFound />} />
                <Route path="*" element={<Navigate to="/404" replace />} />
              </Routes>
            </ErrorBoundary>
            <Toaster />
            <Sonner />
          </WalletProvider>
        </WalletConnectionProvider>
      </TooltipProvider>
    </BrowserRouter>
  );
};

const App = () => {
  console.log("App component rendering");
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
};

export default App;
