import { Routes, Route, Navigate } from "react-router-dom";
import Index from "../../pages/Index";
import NotFound from "../../pages/NotFound";
import CryptoPurchase from "../../pages/CryptoPurchase";
import DepositPage from "../../pages/Deposit";
import EducationPage from "../../pages/Education";
import Community from "../../pages/Community";
import RewardsCenter from "../../pages/RewardsCenter";
import Earn from "../../pages/Earn";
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
import SettingsPage from "../../pages/Settings";
import ConfirmOperation from "../../pages/ConfirmOperation";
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
      
      {/* Earn - Unified hub */}
      <Route path="/earn" element={<Earn />} />
      <Route path="/settings" element={<SettingsPage />} />
      
      {/* Redirects - consolidate fragmented routes */}
      <Route path="/staking" element={<Navigate to="/earn?tab=staking" replace />} />
      <Route path="/dex" element={<Navigate to="/earn?tab=liquidity" replace />} />
      <Route path="/farming" element={<Navigate to="/earn?tab=liquidity" replace />} />
      <Route path="/liquidity-mining" element={<Navigate to="/earn?tab=liquidity" replace />} />
      
      {/* Removed routes - redirect to home */}
      <Route path="/portfolio-analytics" element={<Navigate to="/" replace />} />
      <Route path="/advanced-analytics" element={<Navigate to="/" replace />} />
      <Route path="/compliance" element={<Navigate to="/" replace />} />
      <Route path="/social-trading" element={<Navigate to="/" replace />} />
      <Route path="/advanced-defi" element={<Navigate to="/" replace />} />
      <Route path="/pro" element={<Navigate to="/" replace />} />
      <Route path="/mobile" element={<Navigate to="/" replace />} />
      
      {/* WhatsApp operation confirmation */}
      <Route path="/confirm" element={<ConfirmOperation />} />
      
      {/* Legacy redirects */}
      <Route path="/index" element={<Navigate to="/" replace />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      
      <Route path="" element={<Index />} />
      
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};
