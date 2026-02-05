import { Routes, Route, Navigate } from "react-router-dom";
import Index from "../../pages/Index";
import NotFound from "../../pages/NotFound";
import CryptoPurchase from "../../pages/CryptoPurchase";
import DepositPage from "../../pages/Deposit";
import EducationPage from "../../pages/Education";
import Community from "../../pages/Community";
import RewardsCenter from "../../pages/RewardsCenter";
import LendingPage from "../../pages/LendingPage";
import DeFiInsurance from "../../pages/DeFiInsurance";
import PoolDetailsPage from "../../pages/PoolDetailsPage";
import Analytics from "../../pages/Analytics";
import Wallet from "../../pages/Wallet";
import Security from "../../pages/Security";
import Compliance from "../../pages/Compliance";
import TermsOfService from "../../pages/TermsOfService";
import PrivacyPolicy from "../../pages/PrivacyPolicy";
import Auth from "../../pages/Auth";
import CryptoDetails from "../../pages/CryptoDetails";
import PortfolioAnalytics from "../../pages/PortfolioAnalytics";
import AdvancedAnalytics from "../../pages/AdvancedAnalytics";
import Governance from "../../pages/Governance";
import Trade from "../../pages/Trade";
import Earn from "../../pages/Earn";
import { ProtectedRoute } from "../auth/ProtectedRoute";

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Main Routes */}
      <Route path="/" element={<Index />} />
      <Route path="/auth" element={<Auth />} />
      
      {/* Core DeFi Routes */}
      <Route path="/trade" element={
        <ProtectedRoute requireWallet={true}>
          <Trade />
        </ProtectedRoute>
      } />
      <Route path="/earn" element={
        <ProtectedRoute requireWallet={true}>
          <Earn />
        </ProtectedRoute>
      } />
      <Route path="/lending" element={<LendingPage />} />
      <Route path="/borrow" element={<Navigate to="/lending" replace />} />
      <Route path="/governance" element={<Governance />} />
      <Route path="/analytics" element={<Analytics />} />
      <Route path="/portfolio-analytics" element={<PortfolioAnalytics />} />
      <Route path="/advanced-analytics" element={<AdvancedAnalytics />} />
      
      {/* Legacy DEX routes - redirect to Trade */}
      <Route path="/dex" element={<Navigate to="/trade" replace />} />
      <Route path="/dex/pools/:poolId" element={
        <ProtectedRoute requireWallet={true}>
          <PoolDetailsPage />
        </ProtectedRoute>
      } />
      
      {/* Legacy routes - redirect to Earn */}
      <Route path="/staking" element={<Navigate to="/earn?tab=staking" replace />} />
      <Route path="/farming" element={<Navigate to="/earn?tab=farming" replace />} />
      <Route path="/liquidity-mining" element={<Navigate to="/earn?tab=rewards" replace />} />
      <Route path="/rewards" element={<RewardsCenter />} />
      
      {/* Crypto routes */}
      <Route path="/buy/:symbol" element={<CryptoPurchase />} />
      <Route path="/crypto/:symbol" element={<CryptoDetails />} />
      <Route path="/deposit" element={<DepositPage />} />
      
      {/* Insurance routes */}
      <Route path="/defi-insurance" element={<DeFiInsurance />} />
      <Route path="/blockchain-insurance" element={<DeFiInsurance />} />
      <Route path="/p2p-insurance" element={<DeFiInsurance />} />
      
      {/* Wallet & Security */}
      <Route path="/wallet" element={<Wallet />} />
      <Route path="/security" element={<Security />} />
      <Route path="/compliance" element={<Compliance />} />
      
      {/* Info Pages */}
      <Route path="/education" element={<EducationPage />} />
      <Route path="/community" element={<Community />} />
      <Route path="/terms" element={<TermsOfService />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      
      {/* Legacy redirects */}
      <Route path="/multichain" element={<Navigate to="/trade" replace />} />
      <Route path="/advanced-defi" element={<Navigate to="/trade" replace />} />
      <Route path="/pro" element={<Navigate to="/" replace />} />
      <Route path="/mobile" element={<Navigate to="/" replace />} />
      <Route path="/social" element={<Navigate to="/community" replace />} />
      <Route path="/index" element={<Navigate to="/" replace />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      
      <Route path="" element={<Index />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};