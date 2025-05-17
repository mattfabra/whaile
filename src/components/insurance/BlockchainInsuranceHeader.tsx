
import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const BlockchainInsuranceHeader: React.FC = () => {
  const navigate = useNavigate();
  
  const handleBackClick = () => {
    // Navigate to the main dashboard and show insurance options
    navigate('/', { state: { showInsuranceOptions: true } });
  };

  return (
    <div className="flex items-center">
      <Button 
        variant="ghost" 
        size="sm" 
        className="mr-2"
        onClick={handleBackClick}
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Voltar
      </Button>
      <h1 className="text-2xl font-bold">Blockchain Insurance</h1>
    </div>
  );
};
