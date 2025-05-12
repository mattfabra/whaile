
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useInsurance } from "@/hooks/useInsurance";
import { InsurancePosition } from "@/hooks/insurance/types/insuranceTypes";

export function useInsurancePositionsActions() {
  const [positions, setPositions] = useState<InsurancePosition[]>([]);
  const { toast } = useToast();
  const insurance = useInsurance();
  
  // Handle renewal
  const handleRenew = (id: string) => {
    toast({
      title: "Renovação iniciada",
      description: "Processando a renovação da apólice " + id
    });
  };
  
  // Handle withdrawal
  const handleWithdraw = (id: string) => {
    toast({
      title: "Resgate iniciado",
      description: "Processando o resgate da posição " + id
    });
  };
  
  return {
    positions,
    setPositions,
    handleRenew,
    handleWithdraw,
    insurance
  };
}
