import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import BlockchainInsurance from "./pages/BlockchainInsurance";
import P2PInsurance from "./pages/P2PInsurance";
import CryptoPurchase from "./pages/CryptoPurchase";
import DepositPage from "./pages/Deposit";
import EducationPage from "./pages/Education";
import Community from "./pages/Community";
import RewardsCenter from "./pages/RewardsCenter";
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
        console.log("Applying custom theme color:", userData.customThemeColor);
        const hexToHsl = (hex) => {
          hex = hex.replace(/^#/, '');
          let r = parseInt(hex.slice(0, 2), 16) / 255;
          let g = parseInt(hex.slice(2, 4), 16) / 255;
          let b = parseInt(hex.slice(4, 6), 16) / 255;
          let max = Math.max(r, g, b);
          let min = Math.min(r, g, b);
          let h, s, l = (max + min) / 2;
          
          if (max === min) {
            h = s = 0;
          } else {
            let d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            
            switch (max) {
              case r: h = (g - b) / d + (g < b ? 6 : 0); break;
              case g: h = (b - r) / d + 2; break;
              case b: h = (r - g) / d + 4; break;
              default: h = 0;
            }
            
            h /= 6;
          }
          
          h = Math.round(h * 360);
          s = Math.round(s * 100);
          l = Math.round(l * 100);
          
          return `${h} ${s}% ${l}%`;
        };
        
        const hslColor = hexToHsl(userData.customThemeColor);
        document.documentElement.style.setProperty('--primary', hslColor);
        document.documentElement.style.setProperty('--accent', hslColor);
        document.documentElement.style.setProperty('--ring', hslColor);
        document.documentElement.setAttribute('data-theme', 'custom');
        
        if (userData.customThemeColor === "#ffffff") {
          document.documentElement.classList.add("white-theme");
        } else {
          document.documentElement.classList.remove("white-theme");
        }
        
        console.log("Applied custom theme color:", userData.customThemeColor, "as HSL:", hslColor);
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

const RouteLogger = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  useEffect(() => {
    console.log("Current route:", location.pathname);
    console.log("Search params:", location.search);
    document.title = `WhAiLe - ${location.pathname.substring(1) || 'Home'}`;
    
    if (location.pathname === "/index" || location.pathname === "/home") {
      console.log("Redirecting legacy route to home");
      navigate("/", { replace: true });
    }
    
    const isEmbedded = window.self !== window.top;
    const isExtension = window.location.protocol === "chrome-extension:" || 
                       window.location.protocol === "moz-extension:" ||
                       /Extension/.test(navigator.userAgent);
    
    if ((isEmbedded || isExtension) && location.pathname === "/") {
      console.log("Application loaded in extension or iframe context");
    }

    applyThemeFromStorage();
    console.log("Theme reapplied after route change for path:", location.pathname);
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
    
    if (document.body.children.length <= 1 || document.body.innerHTML.trim() === '') {
      console.log("Empty body detected, forcing re-render");
      window.location.href = '/';
    }
    
    const isNotFoundPage = window.location.pathname === "*" || 
                          window.location.pathname.includes("404");
    
    if (!isNotFoundPage) {
      const timer = setTimeout(() => {
        const mainContent = document.querySelector('main');
        if (mainContent && mainContent.children.length > 0) {
          console.log("Main content loaded successfully");
        } else if (window.location.pathname !== "/") {
          console.log("No main content detected, likely a routing issue");
          navigate("/", { replace: true });
        }
      }, 3000);
      
      return () => clearTimeout(timer);
    }
  }, [navigate]);

  return (
    <ErrorBoundary>
      <RouteLogger />
      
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
        <Route path="/rewards" element={<RewardsCenter />} />
        <Route path="/staking" element={<Staking />} />
        
        <Route path="/index" element={<Navigate to="/" replace />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        
        <Route path="" element={<Index />} />
        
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
  
  useEffect(() => {
    applyThemeFromStorage();
    
    const handleStorageChange = (e) => {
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
            <AppContent />
          </WalletProvider>
        </WalletConnectionProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
