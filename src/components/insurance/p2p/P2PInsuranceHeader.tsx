
import React from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";

export const P2PInsuranceHeader: React.FC = () => {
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
      <h1 className="text-2xl font-bold">P2P Insurance Pool</h1>
    </div>
  );
};
