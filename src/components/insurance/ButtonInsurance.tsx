
import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Shield } from "lucide-react";
import { InsuranceOptionsPopup } from "./InsuranceOptionsPopup";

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
  const [showInsuranceOptions, setShowInsuranceOptions] = useState(false);
  
  const handleOpenOptions = () => {
    setShowInsuranceOptions(true);
  };
  
  return (
    <>
      <Button
        variant={variant}
        size={size}
        className={className}
        onClick={handleOpenOptions}
      >
        <Shield className="mr-2 h-4 w-4" />
        Seguros
      </Button>
      
      <InsuranceOptionsPopup 
        open={showInsuranceOptions} 
        onOpenChange={setShowInsuranceOptions} 
      />
    </>
  );
}
