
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
import { Shield, Laptop, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  
  const {
    coverageAmount,
    setCoverageAmount,
    riskType,
    setRiskType,
    duration,
    setDuration,
    paymentAsset,
    setPaymentAsset,
    availableAssets,
    selectedPaymentAsset,
    isLoading,
    premiumDetails,
    handlePurchase,
    isDemoMode,
    currentBalance,
    formatNumber,
    canPurchase,
    confirmation
  } = useBlockchainInsurance();
  
  const { balance } = useWallet();
  
  const handleBack = () => {
    if (searchParams.get('from') === 'cryptomarket') {
      navigate('/?openCryptoMarket=true');
    } else {
      navigate(-1);
    }
  };
  
  return (
    <div className="min-h-screen bg-background overflow-x-hidden pb-20">
      <Header />
      <main className="w-full max-w-none px-4 sm:px-6 lg:max-w-4xl lg:mx-auto py-4 sm:py-6 space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <BlockchainInsuranceHeader />
          
          {isDemoMode && (
            <Badge variant="warning" className="flex items-center gap-1 self-start sm:self-center">
              <Laptop className="h-3 w-3" />
              <span>Modo Demo Ativo</span>
            </Badge>
          )}
        </div>
        
        <p className="hidden sm:block text-muted-foreground text-sm sm:text-base">
          Proteja seus ativos contra eventos específicos via smart contracts com verificação automatizada por oracles.
        </p>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="lg:col-span-2 w-full">
            <Card className="w-full">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Shield className="h-5 w-5" />
                  Nova Apólice
                </CardTitle>
                <CardDescription className="text-sm hidden sm:block">
                  Configure sua apólice de seguro baseada em blockchain
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 px-4 sm:px-6 pb-8">
                <ScrollArea className="max-h-[75vh] pr-4">
            <BlockchainInputForm
              coverageAmount={coverageAmount}
              setCoverageAmount={setCoverageAmount}
              riskType={riskType}
              setRiskType={setRiskType}
              duration={duration}
              setDuration={setDuration}
              paymentAsset={paymentAsset}
              setPaymentAsset={setPaymentAsset}
              availableAssets={availableAssets}
              selectedPaymentAsset={selectedPaymentAsset}
              currentBalance={currentBalance}
              formatNumber={formatNumber}
            />
                  
                  <Separator className="my-6" />
                  
            <BlockchainPricingCalculator
              premiumDetails={premiumDetails}
              isLoading={isLoading}
              handlePurchase={handlePurchase}
              coverageAmount={coverageAmount}
              currentBalance={currentBalance}
              formatNumber={formatNumber}
              duration={duration}
              canPurchase={canPurchase}
              paymentAsset={selectedPaymentAsset?.symbol}
              selectedAssetBalance={selectedPaymentAsset?.amount}
            />
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
          
          <div className="w-full space-y-4 sm:space-y-6">
            <BlockchainBenefits />
          </div>
        </div>
        
        <InsurancePositionsList />
      </main>

        <InsuranceConfirmationDialog
          open={confirmation.isOpen}
          onOpenChange={confirmation.handleCancel}
          data={confirmation.confirmationData}
          currentBalance={currentBalance}
          onConfirm={confirmation.handleConfirm}
          isLoading={confirmation.isLoading}
        />
    </div>
  );
};

export default BlockchainInsurance;
