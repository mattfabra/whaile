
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
import { toast } from "sonner";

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
  const navigate = useNavigate();
  
  useEffect(() => {
    console.log("Current route:", location.pathname);
    console.log("Search params:", location.search);
    document.title = `WhAiLe - ${location.pathname.substring(1) || 'Home'}`;
    
    // Handle potential broken routes
    if (location.pathname === "/index" || location.pathname === "/home") {
      console.log("Redirecting legacy route to home");
      navigate("/", { replace: true });
    }
    
    // Check for extension or iframe context
    const isEmbedded = window.self !== window.top;
    const isExtension = window.location.protocol === "chrome-extension:" || 
                       window.location.protocol === "moz-extension:" ||
                       /Extension/.test(navigator.userAgent);
    
    if ((isEmbedded || isExtension) && location.pathname === "/") {
      console.log("Application loaded in extension or iframe context");
    }
  }, [location, navigate]);
  
  return null;
};

const AppContent = () => {
  const navigate = useNavigate();
  
  useEffect(() => {
    applyThemeFromStorage();
    console.log("Theme applied from storage");
    console.log("Current URL on mount:", window.location.href);
    console.log("Pathname on mount:", window.location.pathname);
    console.log("Application protocol:", window.location.protocol);
    console.log("Application is in iframe:", window.self !== window.top);
    
    // Force update if we're on a blank screen - extreme case only
    if (document.body.children.length <= 1 || document.body.innerHTML.trim() === '') {
      console.log("Empty body detected, forcing re-render");
      window.location.href = '/';
    }
    
    // Only check for main content if we're on a page that should have it
    // and not on the NotFound page
    const isNotFoundPage = window.location.pathname === "*" || 
                          window.location.pathname.includes("404");
    
    if (!isNotFoundPage) {
      // Use a longer timeout and only show error for real issues
      const timer = setTimeout(() => {
        const mainContent = document.querySelector('main');
        // Check if main exists and has actual content
        if (mainContent && mainContent.children.length > 0) {
          console.log("Main content loaded successfully");
        } else if (window.location.pathname !== "/") {
          // Only redirect if we're not already on the home page
          console.log("No main content detected, likely a routing issue");
          // Try to redirect to home without showing error message
          navigate("/", { replace: true });
        }
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [navigate]);

  return (
    <ErrorBoundary>
      {/* Add route logger */}
      <RouteLogger />
      
      <Routes>
        {/* Home route */}
        <Route path="/" element={<Index />} />
        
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
        
        {/* Legacy routes with redirects */}
        <Route path="/index" element={<Navigate to="/" replace />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        
        {/* Explicitly handle empty path */}
        <Route path="" element={<Index />} />
        
        {/* Catch all route */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      
      <Toaster />
      <Sonner />
    </ErrorBoundary>
  );
};

const App = () => {
  console.log("App component initializing");
  console.log("Window location:", window.location.href);
  console.log("User agent:", navigator.userAgent);
  
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <TooltipProvider>
          <WalletConnectionProvider>
            <WalletProvider>
              <AppContent />
            </WalletProvider>
          </WalletConnectionProvider>
        </TooltipProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
