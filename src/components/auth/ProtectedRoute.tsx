import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { WhaileLoading } from '@/components/whaile/WhaileLoading';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireWallet?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  requireWallet = false 
}) => {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <WhaileLoading variant="screen" text="Verificando autenticação..." />
    );
  }

  // Redirect to auth page if not authenticated
  if (!user) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  // If wallet is required, check for wallet connection
  if (requireWallet) {
    // You can add wallet connection check here if needed
    // For now, we'll allow access if user is authenticated
  }

  return <>{children}</>;
};