
import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const P2PInsuranceHeader: React.FC = () => {
  const navigate = useNavigate();
  
  const handleBackClick = () => {
    navigate('/', { state: { showInsuranceOptions: true } });
  };

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center">
        <Button 
          variant="ghost" 
          size="sm" 
          className="mr-3"
          onClick={handleBackClick}
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Voltar
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Seguro P2P</h1>
          <p className="text-sm text-muted-foreground">
            Proteção descentralizada com rendimentos passivos
          </p>
        </div>
      </div>
    </div>
  );
};
