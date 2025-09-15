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
import BlockchainInsurance from "../../pages/BlockchainInsurance";
import P2PInsurance from "../../pages/P2PInsurance";
import DEX from "../../pages/DEX";
import ProDashboard from "../../pages/ProDashboard";
import MobileDashboard from "../../pages/MobileDashboard";
import Web3Dashboard from "../../pages/Web3Dashboard";
import AdvancedTrading from "../../pages/AdvancedTrading";
import AIAnalytics from "../../pages/AIAnalytics";
import SocialTrading from "../../pages/SocialTrading";
import Auth from "../../pages/Auth";
import CryptoDetails from "../../pages/CryptoDetails";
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
      <Route path="/pro" element={<ProDashboard />} />
      <Route path="/mobile" element={<MobileDashboard />} />
      
      {/* Insurance routes */}
      <Route path="/blockchain-insurance" element={<BlockchainInsurance />} />
      <Route path="/p2p-insurance" element={<P2PInsurance />} />
      
      {/* Web3 Dashboard */}
      <Route path="/web3" element={<Web3Dashboard />} />
      
      <Route path="/index" element={<Navigate to="/" replace />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      
      <Route path="" element={<Index />} />
      
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};