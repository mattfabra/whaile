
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
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Activity, 
  AlertTriangle, 
  FileText, 
  Vote, 
  BarChart3,
  Settings,
  HelpCircle,
  Shield
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { P2PInsuranceHeader } from "@/components/insurance/p2p/P2PInsuranceHeader";
import { P2POnboardingCard } from "@/components/insurance/p2p/P2POnboardingCard";
import { P2PContributionForm } from "@/components/insurance/p2p/P2PContributionForm";
import { YieldDetailsCard } from "@/components/insurance/p2p/YieldDetailsCard";
import { InsuranceConfirmationDialog } from "@/components/insurance/dialogs/InsuranceConfirmationDialog";
import { ClaimsManagement } from "@/components/insurance/claims/ClaimsManagement";
import { GovernancePanel } from "@/components/insurance/governance/GovernancePanel";
import { PoolAnalytics } from "@/components/insurance/analytics/PoolAnalytics";
import { PoolStatusTable } from "@/components/insurance/components/PoolStatusTable";
import { InsurancePositionsList } from "@/components/insurance/InsurancePositionsList";
import { useP2PInsurance } from "@/hooks/insurance/useP2PInsurance";

type UserMode = 'beginner' | 'advanced';

const P2PInsurance = () => {
  const [userMode, setUserMode] = useState<UserMode>('beginner');
  const [showOnboarding, setShowOnboarding] = useState(true);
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
  
  const handleGetStarted = () => {
    setShowOnboarding(false);
    setActiveTab("participate");
  };

  // Show advanced tabs only for advanced users or users with positions
  const showAdvancedTabs = userMode === 'advanced' || userPoolShare > 0;

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <Header />
      <main className="w-full max-w-none px-4 sm:px-6 lg:max-w-6xl lg:mx-auto py-4 sm:py-6 space-y-4 sm:space-y-6">
        <P2PInsuranceHeader />
        
        {showOnboarding && (
          <P2POnboardingCard 
            onGetStarted={handleGetStarted}
            userMode={userMode}
            onModeChange={setUserMode}
          />
        )}

        {!showOnboarding && (
          <>
            <div className="flex justify-between items-center">
              <div className="text-muted-foreground text-sm sm:text-base">
                <p className="mb-2">
                  {userMode === 'beginner' 
                    ? "Participe dos pools de seguro e ganhe rendimentos passivos"
                    : "Contribua para pools de seguros P2P e ganhe rendimentos passivos enquanto ajuda a comunidade"
                  }
                </p>
                {userPoolShare > 0 && (
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-green-600">
                      <Shield className="h-3 w-3 mr-1" />
                      Protegido: {userPoolShare.toFixed(2)}% do pool
                    </Badge>
                  </div>
                )}
              </div>
              
              <div className="flex gap-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setShowOnboarding(true)}
                >
                  <HelpCircle className="h-4 w-4" />
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setUserMode(userMode === 'beginner' ? 'advanced' : 'beginner')}
                >
                  <Settings className="h-4 w-4 mr-2" />
                  {userMode === 'beginner' ? 'Modo Avançado' : 'Modo Simples'}
                </Button>
              </div>
            </div>
            
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4 mb-4 h-auto">
                <TabsTrigger value="participate" className="text-xs sm:text-sm py-2 sm:py-3">
                  <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                  <span>Participar</span>
                </TabsTrigger>
                
                <TabsTrigger value="my-insurance" className="text-xs sm:text-sm py-2 sm:py-3">
                  <Shield className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                  <span>Meus Seguros</span>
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
                  <Card className="w-full">
                    <CardHeader className="pb-4">
                      <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                        <Users className="h-5 w-5" />
                        <span>Contribuir para Pool</span>
                      </CardTitle>
                      <CardDescription className="text-sm">
                        {userMode === 'beginner' 
                          ? "Deposite seus ativos e comece a ganhar rendimentos"
                          : "Forneça liquidez e ganhe rendimentos de prêmios de seguros"
                        }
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
                            <span>Participar do Pool</span>
                          </>
                        )}
                      </Button>
                    </CardFooter>
                  </Card>

                  <div className="space-y-4">
                    <YieldDetailsCard yieldDetails={yieldDetails} />
                    
                    {userMode === 'advanced' && (
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg">Status dos Pools</CardTitle>
                        </CardHeader>
                        <CardContent className="px-2 sm:px-6">
                          <PoolStatusTable pools={pools.slice(0, 3)} loading={loading} />
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              </TabsContent>
              
              <TabsContent value="my-insurance" className="mt-4">
                <div className="space-y-6">
                  <InsurancePositionsList />
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        Meus Sinistros
                      </CardTitle>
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
          </>
        )}
        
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
