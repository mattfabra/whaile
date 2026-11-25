import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { ProtectedRoute } from '../auth/ProtectedRoute';
import { PageLoader } from '../performance/PageLoader';
import { PageTransition } from './PageTransition';


// Eager load - Critical pages
import Index from '../../pages/Index';
import Auth from '../../pages/Auth';
import Earn from '../../pages/Earn';
import BuyTokens from '../../pages/BuyTokens';
import ConfirmOperation from '../../pages/ConfirmOperation';

// Lazy load - Core features
const Analytics = lazy(() => import('../../pages/Analytics'));
const Wallet = lazy(() => import('../../pages/Wallet'));
const LendingPage = lazy(() => import('../../pages/LendingPage'));

// Lazy load - Utility pages
const EducationPage = lazy(() => import('../../pages/Education'));
const DepositPage = lazy(() => import('../../pages/Deposit'));
const CryptoPurchase = lazy(() => import('../../pages/CryptoPurchase'));
const CryptoDetails = lazy(() => import('../../pages/CryptoDetails'));

// Lazy load - Documentation
const Documentation = lazy(() => import('../../pages/Documentation'));
const InstallPWA = lazy(() => import('../../pages/InstallPWA'));
const NotificationSettings = lazy(() => import('../../pages/NotificationSettings'));
const SettingsPage = lazy(() => import('../../pages/Settings'));

// Lazy load - Legal pages
const TermsOfService = lazy(() => import('../../pages/TermsOfService'));
const PrivacyPolicy = lazy(() => import('../../pages/PrivacyPolicy'));
const RiskNotice = lazy(() => import('../../pages/RiskNotice'));
const About = lazy(() => import('../../pages/About'));
const NotFound = lazy(() => import('../../pages/NotFound'));
const Diagnostico = lazy(() => import('../../pages/Diagnostico'));


/** Pré-carrega as rotas mais usadas quando o browser está ocioso. */
const prefetchCriticalRoutes = () => {
  void import('../../pages/Wallet');
};

export const LazyRoutes = () => {
  const location = useLocation();

  useEffect(() => {
    const w = window as unknown as { requestIdleCallback?: (cb: () => void) => number };
    if (typeof w.requestIdleCallback === 'function') {
      w.requestIdleCallback(prefetchCriticalRoutes);
    } else {
      const id = window.setTimeout(prefetchCriticalRoutes, 2500);
      return () => window.clearTimeout(id);
    }
  }, []);

  return (
    <Suspense fallback={<PageLoader />}>
      <AnimatePresence mode="wait" initial={false}>
        <PageTransition key={location.pathname}>
      <Routes location={location}>
        {/* Critical routes - no lazy loading */}
        <Route path="/" element={<Index />} />
        <Route path="/auth" element={<Auth />} />
        
        {/* Crypto routes */}
        <Route path="/buy/:symbol" element={<CryptoPurchase />} />
        <Route path="/crypto/:symbol" element={<CryptoDetails />} />
        <Route path="/deposit" element={<DepositPage />} />
        <Route path="/comprar-tokens" element={<BuyTokens />} />
        <Route path="/quick-trade" element={<Navigate to="/comprar-tokens" replace />} />
        
        {/* Core features - Unified Earn page */}
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/earn" element={<Earn />} />
        <Route path="/lending" element={<LendingPage />} />
        
        
        {/* Analytics routes */}
        <Route path="/analytics" element={<Analytics />} />

        {/* Páginas legadas removidas - redirecionam para a home */}
        <Route path="/governance" element={<Navigate to="/" replace />} />
        <Route path="/multichain" element={<Navigate to="/" replace />} />
        <Route path="/security" element={<Navigate to="/" replace />} />
        <Route path="/security-audit" element={<Navigate to="/" replace />} />
        <Route path="/monitoring" element={<Navigate to="/" replace />} />
        <Route path="/performance" element={<Navigate to="/" replace />} />
        <Route path="/social" element={<Navigate to="/" replace />} />
        <Route path="/community" element={<Navigate to="/" replace />} />
        <Route path="/rewards" element={<Navigate to="/" replace />} />

        {/* Education */}
        <Route path="/education" element={<EducationPage />} />
        
        {/* Insurance & legacy dex routes - redirect to home */}
        <Route path="/defi-insurance" element={<Navigate to="/" replace />} />
        <Route path="/blockchain-insurance" element={<Navigate to="/" replace />} />
        <Route path="/p2p-insurance" element={<Navigate to="/" replace />} />
        <Route path="/dex/pools/:poolId" element={<Navigate to="/earn?tab=liquidity" replace />} />
        
        {/* Diagnóstico interno */}
        <Route path="/diagnostico" element={<Diagnostico />} />

        {/* Documentation */}

        <Route path="/docs" element={<Documentation />} />
        <Route path="/documentation" element={<Documentation />} />
        <Route path="/install" element={<InstallPWA />} />
        
        {/* Notifications */}
        <Route path="/notifications/settings" element={<NotificationSettings />} />
        <Route path="/settings" element={<SettingsPage />} />
        
        {/* Legal pages */}
        <Route path="/terms" element={<TermsOfService />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/riscos" element={<RiskNotice />} />
        <Route path="/about" element={<About />} />
        <Route path="/sobre" element={<Navigate to="/about" replace />} />
        
        {/* WhatsApp operation confirmation */}
        <Route path="/confirm" element={<ConfirmOperation />} />
        <Route path="/confirmar/:id" element={<ConfirmOperation />} />
        <Route path="/confirmar" element={<ConfirmOperation />} />
        
        {/* Redirects - consolidate fragmented routes to Earn hub */}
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
        
        {/* Legacy redirects */}
        <Route path="/index" element={<Navigate to="/" replace />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="" element={<Index />} />
        
        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
        </PageTransition>
      </AnimatePresence>
    </Suspense>
  );
};
