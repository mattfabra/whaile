
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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
import { WalletProvider } from "./contexts/WalletContext";
import { WalletConnectionProvider } from "./contexts/WalletConnectionContext";
import { useEffect } from "react";

// Function to apply saved theme from localStorage
const applyThemeFromStorage = () => {
  try {
    const savedData = localStorage.getItem('whAileUserData');
    if (savedData) {
      const userData = JSON.parse(savedData);
      
      // Apply theme
      if (userData.theme === "light") {
        document.documentElement.classList.remove("dark");
        // Reset custom theme colors
        document.documentElement.style.removeProperty('--primary');
        document.documentElement.style.removeProperty('--accent');
        document.documentElement.style.removeProperty('--ring');
      } else if (userData.theme === "dark") {
        document.documentElement.classList.add("dark");
        // Reset custom theme colors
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
        // Reset custom theme colors
        document.documentElement.style.removeProperty('--primary');
        document.documentElement.style.removeProperty('--accent');
        document.documentElement.style.removeProperty('--ring');
      } else if (userData.theme === "custom") {
        // Apply custom color theme
        document.documentElement.style.setProperty('--primary', userData.customThemeColor);
        document.documentElement.style.setProperty('--accent', userData.customThemeColor);
        document.documentElement.style.setProperty('--ring', userData.customThemeColor);
      }
      
      // Apply animations setting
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
    // Apply theme from storage when the app loads
    applyThemeFromStorage();
  }, []);

  return (
    <BrowserRouter>
      <TooltipProvider>
        <WalletConnectionProvider>
          <WalletProvider>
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
              <Route path="*" element={<NotFound />} />
            </Routes>
            <Toaster />
            <Sonner />
          </WalletProvider>
        </WalletConnectionProvider>
      </TooltipProvider>
    </BrowserRouter>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AppContent />
  </QueryClientProvider>
);

export default App;
