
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

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30000
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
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
  </QueryClientProvider>
);

export default App;
