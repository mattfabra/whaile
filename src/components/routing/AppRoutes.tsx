import { Routes, Route, Navigate } from "react-router-dom";
import Index from "../../pages/Index";
import NotFound from "../../pages/NotFound";
import CryptoPurchase from "../../pages/CryptoPurchase";
import DepositPage from "../../pages/Deposit";
import EducationPage from "../../pages/Education";
import Community from "../../pages/Community";
import RewardsCenter from "../../pages/RewardsCenter";
import Staking from "../../pages/Staking";
import LendingPage from "../../pages/LendingPage";
import DeFiInsurance from "../../pages/DeFiInsurance";
import PoolDetailsPage from "../../pages/PoolDetailsPage";
import Analytics from "../../pages/Analytics";
import MultiChain from "../../pages/MultiChain";
import Wallet from "../../pages/Wallet";
import Security from "../../pages/Security";
import TermsOfService from "../../pages/TermsOfService";
import PrivacyPolicy from "../../pages/PrivacyPolicy";
import Social from "../../pages/Social";
import AdvancedTrading from "../../pages/AdvancedTrading";
import AIAnalytics from "../../pages/AIAnalytics";
import Auth from "../../pages/Auth";
import CryptoDetails from "../../pages/CryptoDetails";
import Governance from "../../pages/Governance";
import { ProtectedRoute } from "../auth/ProtectedRoute";

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Index />} />
      <Route path="/auth" element={<Auth />} />
      
      <Route path="/buy/:symbol" element={<CryptoPurchase />} />
      <Route path="/crypto/:symbol" element={<CryptoDetails />} />
      <Route path="/deposit" element={<DepositPage />} />
      <Route path="/education" element={<EducationPage />} />
      <Route path="/community" element={<Community />} />
      <Route path="/rewards" element={<RewardsCenter />} />
      
      {/* Earn - Unified Staking/Farming/Liquidity page */}
      <Route path="/staking" element={<Staking />} />
      
      {/* Borrow */}
      <Route path="/lending" element={<LendingPage />} />
      
      {/* Insurance */}
      <Route path="/defi-insurance" element={<DeFiInsurance />} />
      <Route path="/blockchain-insurance" element={<DeFiInsurance />} />
      <Route path="/p2p-insurance" element={<DeFiInsurance />} />
      
      {/* Pool Details - kept for deep linking */}
      <Route path="/dex/pools/:poolId" element={
        <ProtectedRoute requireWallet={true}>
          <PoolDetailsPage />
        </ProtectedRoute>
      } />
      
      {/* Analytics and secondary pages */}
      <Route path="/analytics" element={<Analytics />} />
      <Route path="/governance" element={<Governance />} />
      <Route path="/multichain" element={<MultiChain />} />
      <Route path="/security" element={<Security />} />
      <Route path="/terms" element={<TermsOfService />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/social" element={<Social />} />
      <Route path="/wallet" element={<Wallet />} />
      <Route path="/advanced-trading" element={<AdvancedTrading />} />
      <Route path="/ai-analytics" element={<AIAnalytics />} />
      
      {/* Redirects - consolidate fragmented routes */}
      <Route path="/dex" element={<Navigate to="/staking?tab=liquidity" replace />} />
      <Route path="/farming" element={<Navigate to="/staking?tab=farming" replace />} />
      <Route path="/liquidity-mining" element={<Navigate to="/staking?tab=farming" replace />} />
      <Route path="/earn" element={<Navigate to="/staking" replace />} />
      
      {/* Removed routes - redirect to home */}
      <Route path="/portfolio-analytics" element={<Navigate to="/" replace />} />
      <Route path="/advanced-analytics" element={<Navigate to="/" replace />} />
      <Route path="/compliance" element={<Navigate to="/" replace />} />
      <Route path="/social-trading" element={<Navigate to="/" replace />} />
      <Route path="/advanced-defi" element={<Navigate to="/" replace />} />
      <Route path="/pro" element={<Navigate to="/" replace />} />
      <Route path="/mobile" element={<Navigate to="/" replace />} />
      
      {/* Legacy redirects */}
      <Route path="/index" element={<Navigate to="/" replace />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      
      <Route path="" element={<Index />} />
      
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};
