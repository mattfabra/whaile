
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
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

// Route Logger component to debug routing
const RouteLogger = () => {
  const location = useLocation();
  
  useEffect(() => {
    console.log("Current route:", location.pathname);
    console.log("Search params:", location.search);
  }, [location]);
  
  return null;
};

// Redirect handler for index route
const IndexRedirector = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  useEffect(() => {
    if (location.pathname === "/index") {
      console.log("Redirecting from /index to /");
      navigate("/", { replace: true });
    }
  }, [location, navigate]);
  
  return null;
};

const AppContent = () => {
  useEffect(() => {
    applyThemeFromStorage();
    console.log("Theme applied from storage");
    console.log("Current URL on mount:", window.location.href);
    console.log("Pathname on mount:", window.location.pathname);
  }, []);

  return (
    <BrowserRouter>
      <TooltipProvider>
        <WalletConnectionProvider>
          <WalletProvider>
            <ErrorBoundary>
              {/* Add route loggers */}
              <RouteLogger />
              <IndexRedirector />
              
              <Routes>
                {/* Home routes with multiple paths */}
                <Route path="/" element={<Index />} />
                <Route path="/index" element={<Navigate to="/" replace />} />
                <Route path="/home" element={<Navigate to="/" replace />} />
                
                {/* Feature routes */}
                <Route path="/blockchain-insurance" element={<BlockchainInsurance />} />
                <Route path="/p2p-insurance" element={<P2PInsurance />} />
                <Route path="/insurance-dashboard" element={<InsuranceDashboard />} />
                <Route path="/full-coverage-pack" element={<FullCoveragePack />} />
                <Route path="/buy/:symbol" element={<CryptoPurchase />} />
                <Route path="/deposit" element={<DepositPage />} />
                <Route path="/education" element={<EducationPage />} />
                <Route path="/community" element={<Community />} />
                <Route path="/staking" element={<Staking />} />
                
                {/* Catch all route */}
                <Route path="*" element={<NotFound />} />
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
  console.log("App component initializing");
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
};

export default App;
