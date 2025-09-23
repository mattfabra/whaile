import React, { useState } from "react";
import { Header } from "@/components/layout/Header";
import { 
  Card, 
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Shield, Laptop, Users, Vote, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { InsurancePositionsList } from "@/components/insurance/InsurancePositionsList";
import { BlockchainInsuranceHeader } from "@/components/insurance/BlockchainInsuranceHeader";
import { BlockchainInputForm } from "@/components/insurance/blockchain/BlockchainInputForm";
import { BlockchainPricingCalculator } from "@/components/insurance/blockchain/BlockchainPricingCalculator";
import { BlockchainBenefits } from "@/components/insurance/blockchain/BlockchainBenefits";
import { InsuranceConfirmationDialog } from "@/components/insurance/dialogs/InsuranceConfirmationDialog";
import { P2PContributionForm } from "@/components/insurance/p2p/P2PContributionForm";
import { YieldDetailsCard } from "@/components/insurance/p2p/YieldDetailsCard";
import { PoolStatusTable } from "@/components/insurance/components/PoolStatusTable";
import { GovernancePanel } from "@/components/insurance/governance/GovernancePanel";
import { PoolAnalytics } from "@/components/insurance/analytics/PoolAnalytics";
import { ClaimsManagement } from "@/components/insurance/claims/ClaimsManagement";
import { useDeFiInsurance } from "@/hooks/useDeFiInsurance";

const DeFiInsurance = () => {
  const [activeTab, setActiveTab] = useState("contratar");
  
  const {
    // Blockchain insurance props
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
    isLoading: blockchainLoading,
    premiumDetails,
    handleBlockchainPurchase,
    isDemoMode,
    currentBalance,
    formatNumber,
    canPurchase,
    blockchainConfirmation,
    
    // P2P insurance props
    pools,
    selectedPool,
    setSelectedPool,
    contributionAmount,
    setContributionAmount,
    contributionToken,
    setContributionToken,
    lockPeriod,
    setLockPeriod,
    yieldDetails,
    userPoolShare,
    handleJoinPool,
    p2pConfirmation,
    isP2PLoading,
    poolsLoading
  } = useDeFiInsurance();
  
  const isButtonDisabled = !contributionAmount || parseFloat(contributionAmount || "0") <= 0 || isP2PLoading;
  
  return (
    <div className="min-h-screen bg-background overflow-x-hidden pb-20">
      <Header />
      <main className="w-full max-w-none px-4 sm:px-6 lg:max-w-6xl lg:mx-auto py-4 sm:py-6 space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center">
            <div className="mr-4">
              <h1 className="text-2xl font-bold">Seguro DeFi</h1>
              <p className="text-muted-foreground text-sm hidden sm:block">
                Proteção P2P contra falhas e eventos. Tudo em Blockchain. Um seguro nunca foi tão rápido.
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {userPoolShare > 0 && (
              <Badge variant="default" className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                <span>Participando de {pools.filter(pool => userPoolShare > 0).length} pool(s)</span>
              </Badge>
            )}
            
            {isDemoMode && (
              <Badge variant="secondary" className="flex items-center gap-1">
                <Laptop className="h-3 w-3" />
                <span>Modo Demo Ativo</span>
              </Badge>
            )}
          </div>
        </div>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="contratar" className="flex items-center gap-1">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Contratar Seguro</span>
              <span className="sm:hidden">Contratar</span>
            </TabsTrigger>
            <TabsTrigger value="pools" className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Meus Pools</span>
              <span className="sm:hidden">Pools</span>
            </TabsTrigger>
            <TabsTrigger value="governance" className="flex items-center gap-1">
              <Vote className="h-4 w-4" />
              <span className="hidden sm:inline">Votações</span>
              <span className="sm:hidden">Votar</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-1">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Analytics</span>
              <span className="sm:hidden">Stats</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="contratar" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Blockchain Insurance Section */}
              <div className="space-y-4">
                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Shield className="h-5 w-5" />
                      Seguro Blockchain
                    </CardTitle>
                    <CardDescription className="text-sm">
                      Proteção automatizada via smart contracts com verificação por oracles
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 px-4 sm:px-6 pb-4">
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
                    
                    <Separator className="my-4" />
                    
                    <BlockchainPricingCalculator
                      premiumDetails={premiumDetails}
                      isLoading={blockchainLoading}
                      handlePurchase={handleBlockchainPurchase}
                      coverageAmount={coverageAmount}
                      currentBalance={currentBalance}
                      formatNumber={formatNumber}
                      duration={duration}
                      canPurchase={canPurchase}
                      paymentAsset={selectedPaymentAsset?.symbol}
                      selectedAssetBalance={selectedPaymentAsset?.amount}
                    />
                  </CardContent>
                </Card>
              </div>

              {/* P2P Insurance Section */}
              <div className="space-y-4">
                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Users className="h-5 w-5" />
                      Pools P2P
                    </CardTitle>
                    <CardDescription className="text-sm">
                      Contribua para pools comunitários e compartilhe riscos
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 px-4 sm:px-6 pb-4">
                    <P2PContributionForm
                      pools={pools}
                      selectedPool={selectedPool}
                      setSelectedPool={setSelectedPool}
                      contributionAmount={contributionAmount}
                      setContributionAmount={setContributionAmount}
                      selectedToken={contributionToken}
                      setSelectedToken={setContributionToken}
                      lockPeriod={lockPeriod}
                      setLockPeriod={setLockPeriod}
                    />

                    <YieldDetailsCard yieldDetails={yieldDetails} />

                    <Button
                      onClick={handleJoinPool}
                      disabled={isButtonDisabled}
                      className="w-full"
                      size="lg"
                    >
                      {isP2PLoading ? "Processando..." : "Contribuir para Pool"}
                    </Button>
                  </CardContent>
                </Card>
                
                <PoolStatusTable pools={pools} loading={poolsLoading} />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-3">
                <BlockchainBenefits />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="pools" className="space-y-6 mt-6">
            <div className="grid grid-cols-1 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Minhas Posições em Pools
                  </CardTitle>
                  <CardDescription>
                    Acompanhe suas contribuições, participação e retornos em pools P2P
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <InsurancePositionsList />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Gestão de Claims</CardTitle>
                  <CardDescription>
                    Submeta e acompanhe claims para suas apólices ativas
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ClaimsManagement />
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="governance" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Vote className="h-5 w-5" />
                  Governança dos Pools
                </CardTitle>
                <CardDescription>
                  Participe nas decisões dos pools: aprovação de claims, mudanças de regras e propostas
                </CardDescription>
              </CardHeader>
              <CardContent>
                <GovernancePanel />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Analytics e Estatísticas
                </CardTitle>
                <CardDescription>
                  Análise detalhada de performance dos pools, histórico de claims e rentabilidade
                </CardDescription>
              </CardHeader>
              <CardContent>
                <PoolAnalytics />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Confirmation Dialogs */}
        <InsuranceConfirmationDialog
          open={blockchainConfirmation.isOpen}
          onOpenChange={blockchainConfirmation.handleCancel}
          data={blockchainConfirmation.confirmationData}
          currentBalance={currentBalance}
          onConfirm={blockchainConfirmation.handleConfirm}
          isLoading={blockchainConfirmation.isLoading}
        />

        <InsuranceConfirmationDialog
          open={p2pConfirmation.isOpen}
          onOpenChange={p2pConfirmation.handleCancel}
          data={p2pConfirmation.confirmationData}
          currentBalance={currentBalance}
          onConfirm={p2pConfirmation.handleConfirm}
          isLoading={p2pConfirmation.isLoading}
        />
      </main>
    </div>
  );
};

export default DeFiInsurance;