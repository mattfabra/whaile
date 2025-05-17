
import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";

export const BlockchainInsuranceHeader: React.FC = () => {
  const navigate = useNavigate();
  
  const handleBack = () => {
    // Esta função não é mais necessária, mas mantemos para compatibilidade
    // O diálogo agora é aberto pelo DialogTrigger
  };

  return (
    <div className="flex items-center">
      <Dialog>
        <DialogTrigger asChild>
          <Button 
            variant="ghost" 
            size="sm" 
            className="mr-2"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Voltar
          </Button>
        </DialogTrigger>
        <InsuranceOptions />
      </Dialog>
      <h1 className="text-2xl font-bold">Blockchain Insurance</h1>
    </div>
  );
};
