import { SecurityAuditDashboard } from '@/components/security/SecurityAuditDashboard';
import { Header } from '@/components/layout/Header';

const SecurityAudit = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto py-8 px-4">
        <SecurityAuditDashboard />
      </div>
    </div>
  );
};

export default SecurityAudit;
