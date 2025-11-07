import { ContractSecurityDashboard } from '@/components/security/ContractSecurityDashboard';
import { Header } from '@/components/layout/Header';

const SecurityAudit = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto py-8 px-4">
        <ContractSecurityDashboard />
      </div>
    </div>
  );
};

export default SecurityAudit;
