
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Shield } from "lucide-react";
import { InsuranceDialog } from "./InsuranceDialog";

interface ButtonInsuranceProps {
  variant?: "default" | "outline" | "destructive" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

export default function ButtonInsurance({ 
  variant = "outline", 
  size = "default", 
  className = "" 
}: ButtonInsuranceProps) {
  const [showInsuranceDialog, setShowInsuranceDialog] = useState(false);
  
  const handleOpenDialog = () => {
    setShowInsuranceDialog(true);
  };
  
  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={handleOpenDialog}
      >
        <Shield className="mr-2 h-4 w-4" />
        Seguros
      </Button>
      
      <InsuranceDialog 
        open={showInsuranceDialog} 
        onOpenChange={setShowInsuranceDialog} 
      />
    </>
  );
}
