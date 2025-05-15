
import { Routes, Route, Navigate } from "react-router-dom";
import Index from "../../pages/Index";
import NotFound from "../../pages/NotFound";
import CryptoPurchase from "../../pages/CryptoPurchase";
import DepositPage from "../../pages/Deposit";
import EducationPage from "../../pages/Education";
import Community from "../../pages/Community";
import EcoPage from "../../pages/Eco";
import RewardsCenter from "../../pages/RewardsCenter";
import Staking from "../../pages/Staking";
import LendingPage from "../../pages/LendingPage";
import BlockchainInsurance from "../../pages/BlockchainInsurance";
import P2PInsurance from "../../pages/P2PInsurance";
import FullCoverage from "../../pages/FullCoverage";

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Index />} />
      
      <Route path="/buy/:symbol" element={<CryptoPurchase />} />
      <Route path="/deposit" element={<DepositPage />} />
      <Route path="/education" element={<EducationPage />} />
      <Route path="/community" element={<Community />} />
      <Route path="/eco" element={<EcoPage />} />
      <Route path="/rewards" element={<RewardsCenter />} />
      <Route path="/staking" element={<Staking />} />
      <Route path="/lending" element={<LendingPage />} />
      
      {/* Insurance routes */}
      <Route path="/blockchain-insurance" element={<BlockchainInsurance />} />
      <Route path="/p2p-insurance" element={<P2PInsurance />} />
      <Route path="/full-coverage" element={<FullCoverage />} />
      
      <Route path="/index" element={<Navigate to="/" replace />} />
      <Route path="/home" element={<Navigate to="/" replace />} />
      
      <Route path="" element={<Index />} />
      
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};
