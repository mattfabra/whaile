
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Shield, 
  AlertTriangle, 
  FileText, 
  Vote, 
  BarChart3,
  Settings,
  HelpCircle,
  TrendingUp,
  Info
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { P2PInsuranceHeader } from "@/components/insurance/p2p/P2PInsuranceHeader";
import { P2PContributionForm } from "@/components/insurance/p2p/P2PContributionForm";
import { YieldDetailsCard } from "@/components/insurance/p2p/YieldDetailsCard";
import { InsuranceConfirmationDialog } from "@/components/insurance/dialogs/InsuranceConfirmationDialog";
import { ClaimsManagement } from "@/components/insurance/claims/ClaimsManagement";
import { GovernancePanel } from "@/components/insurance/governance/GovernancePanel";
import { PoolAnalytics } from "@/components/insurance/analytics/PoolAnalytics";
import { PoolStatusTable } from "@/components/insurance/components/PoolStatusTable";
import { InsurancePositionsList } from "@/components/insurance/InsurancePositionsList";
import { useP2PInsurance } from "@/hooks/insurance/useP2PInsurance";
import { InlineHelpCard } from "@/components/insurance/p2p/InlineHelpCard";

type UserMode = 'beginner' | 'advanced';

const P2PInsurance = () => {
  const [userMode, setUserMode] = useState<UserMode>('beginner');
  const [activeTab, setActiveTab] = useState("participate");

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
  
  // Show advanced tabs only for advanced users or users with positions
  const showAdvancedTabs = userMode === 'advanced' || userPoolShare > 0;

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <Header />
      <main className="w-full max-w-none px-4 sm:px-6 lg:max-w-6xl lg:mx-auto py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Simplified Header with Context */}
        <div className="space-y-4">
          <P2PInsuranceHeader />
          
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 p-4 rounded-lg border">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 mt-0.5">
                <Shield className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-base mb-1">Seguro Comunitário P2P</h3>
                <p className="text-sm text-muted-foreground mb-3">
                  Proteja seus investimentos DeFi enquanto ganha rendimentos passivos. 
                  A comunidade se protege mutuamente contra hacks e exploits.
                </p>
                <div className="flex items-center gap-4 text-xs">
                  <div className="flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-green-600" />
                    <span>APY: 8.6%</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="h-3 w-3 text-blue-600" />
                    <span>483 participantes</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Shield className="h-3 w-3 text-purple-600" />
                    <span>$4.5M protegidos</span>
                  </div>
                </div>
              </div>
              
              <div className="flex gap-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  className="text-xs"
                >
                  <HelpCircle className="h-3 w-3 mr-1" />
                  Como funciona?
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setUserMode(userMode === 'beginner' ? 'advanced' : 'beginner')}
                  className="text-xs"
                >
                  <Settings className="h-3 w-3 mr-1" />
                  {userMode === 'beginner' ? 'Avançado' : 'Simples'}
                </Button>
              </div>
            </div>
          </div>

          {userPoolShare > 0 && (
            <div className="bg-green-50 dark:bg-green-950/20 p-3 rounded-lg border border-green-200 dark:border-green-800">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-green-700 bg-green-100 dark:text-green-400 dark:bg-green-900/50">
                  <Shield className="h-3 w-3 mr-1" />
                  Protegido: {userPoolShare.toFixed(2)}% do pool
                </Badge>
                <span className="text-xs text-green-700 dark:text-green-400">
                  Você está protegido e ganhando rendimentos!
                </span>
              </div>
            </div>
          )}
        </div>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 mb-4 h-auto">
            <TabsTrigger value="participate" className="text-xs sm:text-sm py-2 sm:py-3">
              <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span>Participar</span>
            </TabsTrigger>
            
            <TabsTrigger value="my-positions" className="text-xs sm:text-sm py-2 sm:py-3">
              <Shield className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span>Minhas Posições</span>
            </TabsTrigger>
            
            {showAdvancedTabs && (
              <>
                <TabsTrigger value="governance" className="text-xs sm:text-sm py-2 sm:py-3">
                  <Vote className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                  <span>Governança</span>
                </TabsTrigger>
                
                <TabsTrigger value="analytics" className="text-xs sm:text-sm py-2 sm:py-3">
                  <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                  <span>Analytics</span>
                </TabsTrigger>
              </>
            )}
          </TabsList>
          
          <TabsContent value="participate" className="mt-4">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Left Column - Contribution Form */}
              <div className="space-y-4">
                <Card className="w-full">
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                      <Users className="h-5 w-5" />
                      <span>Fazer Contribuição</span>
                    </CardTitle>
                    <CardDescription className="text-sm">
                      Deposite seus ativos para ganhar rendimentos e obter proteção contra riscos DeFi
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
                          <span>Valor mínimo não atingido</span>
                        </>
                      ) : (
                        <>
                          <Users className="mr-2 h-4 w-4" />
                          <span>Contribuir para o Pool</span>
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>

                {/* Inline Help for Beginners */}
                {userMode === 'beginner' && (
                  <InlineHelpCard />
                )}
              </div>

              {/* Right Column - Details and Info */}
              <div className="space-y-4">
                <YieldDetailsCard yieldDetails={yieldDetails} />
                
                {/* Quick Stats for Advanced Users */}
                {userMode === 'advanced' && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <BarChart3 className="h-4 w-4" />
                        Status dos Pools
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="px-2 sm:px-6">
                      <PoolStatusTable pools={pools.slice(0, 3)} loading={loading} />
                    </CardContent>
                  </Card>
                )}

                {/* Risk Information */}
                <Card className="border-amber-200 bg-amber-50/50 dark:bg-amber-950/10">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Info className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                      <div className="text-sm">
                        <p className="font-medium text-amber-800 dark:text-amber-400 mb-1">
                          Informações importantes
                        </p>
                        <ul className="text-amber-700 dark:text-amber-500 space-y-1 text-xs">
                          <li>• Seus fundos ficam bloqueados pelo período selecionado</li>
                          <li>• Rendimentos são pagos automaticamente</li>
                          <li>• Cobertura ativa imediatamente após contribuição</li>
                          <li>• Taxa de serviço: 1% sobre rendimentos</li>
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="my-positions" className="mt-4">
            <div className="space-y-6">
              <InsurancePositionsList />
              
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Meus Sinistros
                  </CardTitle>
                  <CardDescription>
                    Solicite compensação por perdas cobertas pelo seguro
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ClaimsManagement />
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          {showAdvancedTabs && (
            <>
              <TabsContent value="governance" className="mt-4">
                <GovernancePanel />
              </TabsContent>
              
              <TabsContent value="analytics" className="mt-4">
                <PoolAnalytics />
              </TabsContent>
            </>
          )}
        </Tabs>
        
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
