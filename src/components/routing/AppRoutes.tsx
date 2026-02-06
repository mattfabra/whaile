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
import DEX from "../../pages/DEX";
import PoolDetailsPage from "../../pages/PoolDetailsPage";
import Analytics from "../../pages/Analytics";
import LiquidityMining from "../../pages/LiquidityMining";
import ProDashboard from "../../pages/ProDashboard";
import MobileDashboard from "../../pages/MobileDashboard";
import MultiChain from "../../pages/MultiChain";
import Wallet from "../../pages/Wallet";
import Security from "../../pages/Security";
import Compliance from "../../pages/Compliance";
import TermsOfService from "../../pages/TermsOfService";
import PrivacyPolicy from "../../pages/PrivacyPolicy";
import Social from "../../pages/Social";
import AdvancedDeFi from "../../pages/AdvancedDeFi";
import AdvancedTrading from "../../pages/AdvancedTrading";
import AIAnalytics from "../../pages/AIAnalytics";
import SocialTrading from "../../pages/SocialTrading";
import Auth from "../../pages/Auth";
import CryptoDetails from "../../pages/CryptoDetails";
import Farming from "../../pages/Farming";
import PortfolioAnalytics from "../../pages/PortfolioAnalytics";
import AdvancedAnalytics from "../../pages/AdvancedAnalytics";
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
      <Route path="/staking" element={<Staking />} />
      <Route path="/lending" element={<LendingPage />} />
      <Route path="/dex" element={
        <ProtectedRoute requireWallet={true}>
          <DEX />
        </ProtectedRoute>
      } />
      <Route path="/dex/pools/:poolId" element={
        <ProtectedRoute requireWallet={true}>
          <PoolDetailsPage />
        </ProtectedRoute>
      } />
      <Route path="/analytics" element={<Analytics />} />
      <Route path="/portfolio-analytics" element={<PortfolioAnalytics />} />
      <Route path="/advanced-analytics" element={<AdvancedAnalytics />} />
      <Route path="/governance" element={<Governance />} />
        <Route path="/multichain" element={<MultiChain />} />
        <Route path="/security" element={<Security />} />
        <Route path="/compliance" element={<Compliance />} />
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/social" element={<Social />} />
        <Route path="/advanced-defi" element={<AdvancedDeFi />} />
      <Route path="/liquidity-mining" element={<LiquidityMining />} />
      <Route path="/farming" element={<Farming />} />
      <Route path="/pro" element={<ProDashboard />} />
      <Route path="/mobile" element={<MobileDashboard />} />
      <Route path="/wallet" element={<Wallet />} />
      
      {/* Insurance routes */}
      <Route path="/defi-insurance" element={<DeFiInsurance />} />
      <Route path="/blockchain-insurance" element={<DeFiInsurance />} />
      <Route path="/p2p-insurance" element={<DeFiInsurance />} />
      
      <Route path="/index" element={<Navigate to="/" replace />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      
      <Route path="" element={<Index />} />
      
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};