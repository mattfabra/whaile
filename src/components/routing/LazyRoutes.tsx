import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '../auth/ProtectedRoute';
import { PageLoader } from '../performance/PageLoader';

// Eager load - Critical pages
import Index from '../../pages/Index';
import Auth from '../../pages/Auth';

// Lazy load - Secondary pages
const Analytics = lazy(() => import('../../pages/Analytics'));
const Wallet = lazy(() => import('../../pages/Wallet'));
const Staking = lazy(() => import('../../pages/Staking'));
const DEX = lazy(() => import('../../pages/DEX'));
const LendingPage = lazy(() => import('../../pages/LendingPage'));
const Farming = lazy(() => import('../../pages/Farming'));
const Governance = lazy(() => import('../../pages/Governance'));
const ProDashboard = lazy(() => import('../../pages/ProDashboard'));
const MonitoringDashboard = lazy(() => import('../../pages/MonitoringDashboard'));
const PerformanceDashboard = lazy(() => import('../../pages/PerformanceDashboard'));
const PortfolioAnalytics = lazy(() => import('../../pages/PortfolioAnalytics'));
const AdvancedAnalytics = lazy(() => import('../../pages/AdvancedAnalytics'));

// Lazy load - Utility pages
const Community = lazy(() => import('../../pages/Community'));
const EducationPage = lazy(() => import('../../pages/Education'));
const RewardsCenter = lazy(() => import('../../pages/RewardsCenter'));
const DepositPage = lazy(() => import('../../pages/Deposit'));
const CryptoPurchase = lazy(() => import('../../pages/CryptoPurchase'));
const CryptoDetails = lazy(() => import('../../pages/CryptoDetails'));

// Lazy load - Advanced features
const MultiChain = lazy(() => import('../../pages/MultiChain'));
const Security = lazy(() => import('../../pages/Security'));
const SecurityAudit = lazy(() => import('../../pages/SecurityAudit'));
const Compliance = lazy(() => import('../../pages/Compliance'));
const Social = lazy(() => import('../../pages/Social'));
const AdvancedDeFi = lazy(() => import('../../pages/AdvancedDeFi'));
const LiquidityMining = lazy(() => import('../../pages/LiquidityMining'));
const MobileDashboard = lazy(() => import('../../pages/MobileDashboard'));
const DeFiInsurance = lazy(() => import('../../pages/DeFiInsurance'));
const PoolDetailsPage = lazy(() => import('../../pages/PoolDetailsPage'));

// Lazy load - Documentation
const Documentation = lazy(() => import('../../pages/Documentation'));
const InstallPWA = lazy(() => import('../../pages/InstallPWA'));
const NotificationSettings = lazy(() => import('../../pages/NotificationSettings'));

// Lazy load - Legal pages
const TermsOfService = lazy(() => import('../../pages/TermsOfService'));
const PrivacyPolicy = lazy(() => import('../../pages/PrivacyPolicy'));
const NotFound = lazy(() => import('../../pages/NotFound'));

export const LazyRoutes = () => {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Critical routes - no lazy loading */}
        <Route path="/" element={<Index />} />
        <Route path="/auth" element={<Auth />} />
        
        {/* Crypto routes */}
        <Route path="/buy/:symbol" element={<CryptoPurchase />} />
        <Route path="/crypto/:symbol" element={<CryptoDetails />} />
        <Route path="/deposit" element={<DepositPage />} />
        
        {/* Core features */}
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/staking" element={<Staking />} />
        <Route path="/lending" element={<LendingPage />} />
        <Route path="/farming" element={<Farming />} />
        
        {/* DEX routes with protection */}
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
        
        {/* Analytics routes */}
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/portfolio-analytics" element={<PortfolioAnalytics />} />
        <Route path="/advanced-analytics" element={<AdvancedAnalytics />} />
        
        {/* Governance */}
        <Route path="/governance" element={<Governance />} />
        
        {/* Advanced features */}
        <Route path="/multichain" element={<MultiChain />} />
        <Route path="/security" element={<Security />} />
        <Route path="/security-audit" element={<SecurityAudit />} />
        <Route path="/monitoring" element={<MonitoringDashboard />} />
        <Route path="/performance" element={<PerformanceDashboard />} />
        <Route path="/compliance" element={<Compliance />} />
        <Route path="/social" element={<Social />} />
        <Route path="/advanced-defi" element={<AdvancedDeFi />} />
        <Route path="/liquidity-mining" element={<LiquidityMining />} />
        <Route path="/pro" element={<ProDashboard />} />
        <Route path="/mobile" element={<MobileDashboard />} />
        
        {/* Community routes */}
        <Route path="/education" element={<EducationPage />} />
        <Route path="/community" element={<Community />} />
        <Route path="/rewards" element={<RewardsCenter />} />
        
        {/* Insurance routes */}
        <Route path="/defi-insurance" element={<DeFiInsurance />} />
        <Route path="/blockchain-insurance" element={<DeFiInsurance />} />
        <Route path="/p2p-insurance" element={<DeFiInsurance />} />
        
        {/* Documentation */}
        <Route path="/docs" element={<Documentation />} />
        <Route path="/documentation" element={<Documentation />} />
        <Route path="/install" element={<InstallPWA />} />
        
        {/* Notifications */}
        <Route path="/notifications/settings" element={<NotificationSettings />} />
        
        {/* Legal pages */}
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        
        {/* Redirects */}
        <Route path="/index" element={<Navigate to="/" replace />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="" element={<Index />} />
        
        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
};
