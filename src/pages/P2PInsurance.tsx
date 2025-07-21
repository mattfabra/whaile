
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
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Users, Activity, AlertTriangle, FileText, Vote, BarChart3 } from "lucide-react";
import { InsurancePositionsList } from "@/components/insurance/InsurancePositionsList";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PoolStatusTable } from "@/components/insurance/components/PoolStatusTable";
import { P2PInsuranceHeader } from "@/components/insurance/p2p/P2PInsuranceHeader";
import { P2PContributionForm } from "@/components/insurance/p2p/P2PContributionForm";
import { YieldDetailsCard } from "@/components/insurance/p2p/YieldDetailsCard";
import { InsuranceConfirmationDialog } from "@/components/insurance/dialogs/InsuranceConfirmationDialog";
import { ClaimsManagement } from "@/components/insurance/claims/ClaimsManagement";
import { GovernancePanel } from "@/components/insurance/governance/GovernancePanel";
import { PoolAnalytics } from "@/components/insurance/analytics/PoolAnalytics";
import { useP2PInsurance } from "@/hooks/insurance/useP2PInsurance";

const P2PInsurance = () => {
  const {
    selectedPool,
    setSelectedPool,
    contributionAmount,
    setContributionAmount,
    selectedToken,
    setSelectedToken,
    lockPeriod,
    setLockPeriod,
    isLoading,
    pools,
    loading,
    yieldDetails,
    handleJoinPool,
    isAmountValid,
    userPoolShare,
    currentBalance,
    confirmation
  } = useP2PInsurance();
  
  const amount = parseFloat(contributionAmount);
  const isButtonDisabled = isLoading || !contributionAmount || isNaN(amount) || amount <= 0 || !isAmountValid();
  
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <Header />
      <main className="w-full max-w-none px-4 sm:px-6 lg:max-w-6xl lg:mx-auto py-4 sm:py-6 space-y-4 sm:space-y-6">
        <P2PInsuranceHeader />
        
        <div className="text-muted-foreground text-sm sm:text-base">
          <p className="mb-2">
            Contribua para pools de seguros P2P e ganhe rendimentos passivos enquanto ajuda a comunidade.
          </p>
          {userPoolShare > 0 && (
            <p className="font-medium text-green-600 text-sm">
              Sua participação atual: {userPoolShare.toFixed(2)}% do pool
            </p>
          )}
        </div>
        
        <Tabs defaultValue="contribute" className="w-full">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-5 mb-4 h-auto">
            <TabsTrigger value="contribute" className="text-xs sm:text-sm py-2 sm:py-3">
              <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Contribuir</span>
              <span className="sm:hidden">Pool</span>
            </TabsTrigger>
            <TabsTrigger value="claims" className="text-xs sm:text-sm py-2 sm:py-3">
              <FileText className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Sinistros</span>
              <span className="sm:hidden">Claims</span>
            </TabsTrigger>
            <TabsTrigger value="governance" className="text-xs sm:text-sm py-2 sm:py-3">
              <Vote className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Governança</span>
              <span className="sm:hidden">Gov</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="text-xs sm:text-sm py-2 sm:py-3">
              <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Analytics</span>
              <span className="sm:hidden">Data</span>
            </TabsTrigger>
            <TabsTrigger value="pools" className="text-xs sm:text-sm py-2 sm:py-3">
              <Activity className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Status</span>
              <span className="sm:hidden">Status</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="contribute" className="mt-4">
            <Card className="w-full">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <Users className="h-5 w-5" />
                  <span className="hidden sm:inline">Contribuir para Pool P2P</span>
                  <span className="sm:hidden">Pool P2P</span>
                </CardTitle>
                <CardDescription className="text-sm">
                  Forneça liquidez e ganhe rendimentos de prêmios de seguros
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 px-4 sm:px-6">
                <P2PContributionForm 
                  contributionAmount={contributionAmount}
                  setContributionAmount={setContributionAmount}
                  selectedToken={selectedToken}
                  setSelectedToken={setSelectedToken}
                  lockPeriod={lockPeriod}
                  setLockPeriod={setLockPeriod}
                />
                
                <Separator className="my-4" />
                
                <YieldDetailsCard yieldDetails={yieldDetails} />
              </CardContent>
              <CardFooter className="px-4 sm:px-6">
                <Button 
                  className="w-full min-h-[44px] text-sm sm:text-base" 
                  onClick={handleJoinPool}
                  disabled={isButtonDisabled}
                >
                  {isLoading ? (
                    <>Processando...</>
                  ) : isButtonDisabled && contributionAmount && !isAmountValid() ? (
                    <>
                      <AlertTriangle className="mr-2 h-4 w-4" />
                      <span className="hidden sm:inline">Valor mínimo não atingido</span>
                      <span className="sm:hidden">Valor mínimo</span>
                    </>
                  ) : (
                    <>
                      <Users className="mr-2 h-4 w-4" />
                      <span className="hidden sm:inline">Contribuir para Pool</span>
                      <span className="sm:hidden">Contribuir</span>
                    </>
                  )}
                </Button>
              </CardFooter>
            </Card>
          </TabsContent>
          
          <TabsContent value="claims" className="mt-4">
            <ClaimsManagement />
          </TabsContent>
          
          <TabsContent value="governance" className="mt-4">
            <GovernancePanel />
          </TabsContent>
          
          <TabsContent value="analytics" className="mt-4">
            <PoolAnalytics />
          </TabsContent>
          
          <TabsContent value="pools" className="mt-4">
            <Card className="w-full">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg sm:text-xl">Status dos Pools</CardTitle>
                <CardDescription className="text-sm">
                  Visão detalhada de todos os pools de seguro P2P disponíveis
                </CardDescription>
              </CardHeader>
              <CardContent className="px-2 sm:px-6">
                <div className="w-full overflow-x-auto">
                  <PoolStatusTable pools={pools} loading={loading} />
                </div>
                
                <div className="mt-4 text-xs text-muted-foreground px-2">
                  <ul className="space-y-1">
                    <li><strong>Liquidez Total:</strong> Total de ativos depositados no pool</li>
                    <li><strong>APY:</strong> Rendimento anual percentual estimado</li>
                    <li><strong>Cobertura:</strong> Razão entre ativos e sinistros em % (maior é melhor)</li>
                    <li><strong>Risco:</strong> Classificação de risco baseada em histórico e exposição</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        
        <InsurancePositionsList />
        
        <InsuranceConfirmationDialog
          open={confirmation.isOpen}
          onOpenChange={confirmation.handleCancel}
          data={confirmation.confirmationData}
          currentBalance={currentBalance}
          onConfirm={confirmation.handleConfirm}
          isLoading={confirmation.isLoading}
        />
      </main>
    </div>
  );
};

export default P2PInsurance;
