import React, { useState } from "react";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Users, ShieldCheck } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

interface InsuranceOptionsProps {
  onClose?: () => void;
}

export const InsuranceOptions: React.FC<InsuranceOptionsProps> = ({ onClose }) => {
  const navigate = useNavigate();
  
  const handleOptionSelect = (path: string) => {
    // Navigate to the selected insurance path
    navigate(path);
    
    // Close the dialog if onClose is provided
    if (onClose) {
      onClose();
    } else {
      // Otherwise find and click the close button for backward compatibility
      const closeButton = document.querySelector('[aria-label="Close"]') as HTMLButtonElement;
      if (closeButton) {
        closeButton.click();
      }
    }
  };
  
  return (
    <DialogContent className="sm:max-w-[550px] max-h-[85vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Opções de Seguro</DialogTitle>
        <DialogDescription>
          Proteja seus ativos digitais com nossa plataforma de seguros blockchain
        </DialogDescription>
      </DialogHeader>
      
      <div className="mt-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <InsuranceOption
            icon={<Shield className="h-10 w-10 text-primary" />}
            title="Blockchain Insurance"
            description="Proteção contra falhas de smart contracts, atrasos e outros riscos verificáveis on-chain"
            onClick={() => handleOptionSelect('/blockchain-insurance')}
          />
          
          <InsuranceOption
            icon={<Users className="h-10 w-10 text-primary" />}
            title="P2P Insurance"
            description="Soluções de seguro descentralizado peer-to-peer com alta rentabilidade"
            onClick={() => handleOptionSelect('/p2p-insurance')}
          />
          
          <InsuranceOption
            icon={<ShieldCheck className="h-10 w-10 text-primary" />}
            title="Full Coverage Pack"
            description="Proteção completa combinando blockchain e P2P com desconto"
            onClick={() => handleOptionSelect('/full-coverage')}
          />
        </div>
      </div>
    </DialogContent>
  );
};

interface InsuranceOptionProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
}

const InsuranceOption: React.FC<InsuranceOptionProps> = ({
  icon,
  title,
  description,
  onClick,
}) => {
  return (
    <Card className="p-4 hover:shadow-md transition-all cursor-pointer flex flex-col h-full">
      <div className="flex-1">
        <div className="flex justify-center mb-2">{icon}</div>
        <h3 className="font-medium text-center mb-2">{title}</h3>
        <p className="text-xs text-muted-foreground text-center">{description}</p>
      </div>
      <Button 
        onClick={onClick}
        className="mt-4 w-full"
        variant="outline"
      >
        Selecionar
      </Button>
    </Card>
  );
};
