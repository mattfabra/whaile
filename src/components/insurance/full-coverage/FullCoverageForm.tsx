
import React, { useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShieldCheck } from "lucide-react";
import { CoverageInputSection } from "./CoverageInputSection";
import { CoverageComparisonTable } from "./CoverageComparisonTable";
import { InsuranceConfirmationDialog } from "@/components/insurance/dialogs/InsuranceConfirmationDialog";
import { useInsurance } from "@/hooks/useInsurance";
import { useWallet } from "@/contexts/WalletContext";
import { useInsuranceConfirmation } from "@/hooks/insurance/useInsuranceConfirmation";

export const FullCoverageForm: React.FC = () => {
  const { createFullCoverage } = useInsurance();
  const { balance } = useWallet();
  const confirmation = useInsuranceConfirmation();
  const [coverageAmount, setCoverageAmount] = useState<string>("");
  
  const calculatePremium = () => {
    const amount = parseFloat(coverageAmount);
    if (isNaN(amount)) return { blockchain: 0, p2p: 0, discount: 0, total: 0 };
    
    const blockchainPremium = amount * 0.05;
    const p2pPremium = amount * 0.03;
    const subtotal = blockchainPremium + p2pPremium;
    const discount = subtotal * 0.1;
    const totalPremium = subtotal - discount;
    
    return {
      blockchain: blockchainPremium,
      p2p: p2pPremium,
      discount,
      total: totalPremium
    };
  };
  
  const premiumDetails = calculatePremium();
  
  const handleActivate = async () => {
    const amount = parseFloat(coverageAmount);
    if (isNaN(amount) || amount <= 0) return;
    
    confirmation.showConfirmation(
      {
        type: 'fullCoverage',
        amount: premiumDetails.total,
        coverageAmount: amount,
        premium: premiumDetails.total
      },
      async () => {
        const policy = await createFullCoverage(amount);
        if (policy) {
          setCoverageAmount("");
        }
      }
    );
  };
  
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            Full Coverage Pack
          </CardTitle>
          <CardDescription>
            Obtenha proteção completa contra todos os tipos de riscos
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <CoverageInputSection 
            coverageAmount={coverageAmount}
            setCoverageAmount={setCoverageAmount}
            premiumDetails={premiumDetails}
          />
          
          <div className="mt-4">
            <CoverageComparisonTable />
          </div>
        </CardContent>
        <CardFooter>
          <Button 
            className="w-full" 
            onClick={handleActivate}
            disabled={confirmation.isLoading || !coverageAmount || parseFloat(coverageAmount) <= 0}
          >
            {confirmation.isLoading ? (
              <>Processando...</>
            ) : (
              <>
                <ShieldCheck className="mr-2 h-4 w-4" />
                Ativar Full Coverage Pack
              </>
            )}
          </Button>
        </CardFooter>
      </Card>

      <InsuranceConfirmationDialog
        open={confirmation.isOpen}
        onOpenChange={confirmation.handleCancel}
        data={confirmation.confirmationData}
        currentBalance={balance}
        onConfirm={confirmation.handleConfirm}
        isLoading={confirmation.isLoading}
      />
    </>
  );
};
