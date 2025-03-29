
import { P2PInsuranceDashboard } from "@/components/insurance/P2PInsuranceDashboard";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";

const P2PInsuranceDashboardPage = () => {
  const navigate = useNavigate();
  
  return (
    <div className="container mx-auto p-4">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>
      
      <div className="flex items-center gap-3 mb-6">
        <Shield className="h-7 w-7 text-primary" />
        <h1 className="text-3xl font-bold">Dashboard de Seguro P2P</h1>
      </div>
      
      <P2PInsuranceDashboard />
    </div>
  );
};

export default P2PInsuranceDashboardPage;
