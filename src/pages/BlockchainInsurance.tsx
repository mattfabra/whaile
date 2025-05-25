
import React from "react";
import { Header } from "@/components/layout/Header";
import { 
  Card, 
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Shield, Laptop } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { InsurancePositionsList } from "@/components/insurance/InsurancePositionsList";
import { BlockchainInsuranceHeader } from "@/components/insurance/BlockchainInsuranceHeader";
import { BlockchainInputForm } from "@/components/insurance/blockchain/BlockchainInputForm";
import { BlockchainPricingCalculator } from "@/components/insurance/blockchain/BlockchainPricingCalculator";
import { BlockchainBenefits } from "@/components/insurance/blockchain/BlockchainBenefits";
import { InsuranceConfirmationDialog } from "@/components/insurance/dialogs/InsuranceConfirmationDialog";
import { useBlockchainInsurance } from "@/hooks/useBlockchainInsurance";
import { useWallet } from "@/contexts/WalletContext";
import { Badge } from "@/components/ui/badge";

const BlockchainInsurance = () => {
  const {
    coverageAmount,
    setCoverageAmount,
    riskType,
    setRiskType,
    duration,
    setDuration,
    isLoading,
    premiumDetails,
    handlePurchase,
    isDemoMode,
    confirmation
  } = useBlockchainInsurance();
  
  const { balance } = useWallet();
  
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-3xl py-6 space-y-6">
        <div className="flex items-center justify-between">
          <BlockchainInsuranceHeader />
          
          {isDemoMode && (
            <Badge variant="warning" className="flex items-center gap-1">
              <Laptop className="h-3 w-3" />
              <span>Modo Demo Ativo</span>
            </Badge>
          )}
        </div>
        
        <p className="text-muted-foreground">
          Proteja seus ativos contra eventos específicos via smart contracts com verificação automatizada por oracles.
        </p>
        
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Nova Apólice
                </CardTitle>
                <CardDescription>
                  Configure sua apólice de seguro baseada em blockchain
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <BlockchainInputForm 
                  coverageAmount={coverageAmount}
                  setCoverageAmount={setCoverageAmount}
                  riskType={riskType}
                  setRiskType={setRiskType}
                  duration={duration}
                  setDuration={setDuration}
                />
                
                <Separator className="my-4" />
                
                <BlockchainPricingCalculator 
                  premiumDetails={premiumDetails}
                  isLoading={isLoading}
                  handlePurchase={handlePurchase}
                  coverageAmount={coverageAmount}
                />
              </CardContent>
            </Card>
          </div>
          
          <div className="space-y-6">
            <BlockchainBenefits />
          </div>
        </div>
        
        <InsurancePositionsList />
      </main>

      <InsuranceConfirmationDialog
        open={confirmation.isOpen}
        onOpenChange={confirmation.handleCancel}
        data={confirmation.confirmationData}
        currentBalance={balance}
        onConfirm={confirmation.handleConfirm}
        isLoading={confirmation.isLoading}
      />
    </div>
  );
};

export default BlockchainInsurance;
