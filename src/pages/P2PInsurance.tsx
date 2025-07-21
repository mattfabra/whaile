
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
  TrendingUp,
  Bell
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

const P2PInsurance = () => {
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

  // Mock pending votes count
  const pendingVotes = 2;

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <Header />
      <main className="w-full max-w-none px-4 sm:px-6 lg:max-w-6xl lg:mx-auto py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Clean Header */}
        <div className="space-y-4">
          <P2PInsuranceHeader />
          
          {/* Compact Stats Bar */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 p-4 rounded-lg border">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-6 text-sm">
                <div className="flex items-center gap-1">
                  <TrendingUp className="h-4 w-4 text-green-600" />
                  <span className="font-medium">APY: 8.6%</span>
                </div>
                <div className="flex items-center gap-1">
                  <Users className="h-4 w-4 text-blue-600" />
                  <span>483 participantes</span>
                </div>
                <div className="flex items-center gap-1">
                  <Shield className="h-4 w-4 text-purple-600" />
                  <span>$4.5M protegidos</span>
                </div>
              </div>
              
              {pendingVotes > 0 && (
                <Badge variant="destructive" className="animate-pulse">
                  <Bell className="h-3 w-3 mr-1" />
                  {pendingVotes} votações pendentes
                </Badge>
              )}
            </div>
          </div>

          {/* User Position Status */}
          {userPoolShare > 0 && (
            <div className="bg-green-50 dark:bg-green-950/20 p-3 rounded-lg border border-green-200 dark:border-green-800">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-green-700 bg-green-100 dark:text-green-400 dark:bg-green-900/50">
                  <Shield className="h-3 w-3 mr-1" />
                  Participação ativa: {userPoolShare.toFixed(2)}%
                </Badge>
                <span className="text-sm text-green-700 dark:text-green-400">
                  Protegido e gerando rendimentos
                </span>
              </div>
            </div>
          )}
        </div>
        
        {/* Main Tabs - All visible for everyone */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-4 h-auto">
            <TabsTrigger value="participate" className="text-xs sm:text-sm py-2 sm:py-3">
              <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span>Participar</span>
            </TabsTrigger>
            
            <TabsTrigger value="my-positions" className="text-xs sm:text-sm py-2 sm:py-3">
              <Shield className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span>Meus Pools</span>
            </TabsTrigger>
            
            <TabsTrigger value="governance" className="text-xs sm:text-sm py-2 sm:py-3 relative">
              <Vote className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span>Votações</span>
              {pendingVotes > 0 && (
                <div className="absolute -top-1 -right-1 h-2 w-2 bg-red-500 rounded-full animate-pulse" />
              )}
            </TabsTrigger>
            
            <TabsTrigger value="analytics" className="text-xs sm:text-sm py-2 sm:py-3">
              <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
              <span>Analytics</span>
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="participate" className="mt-4">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Left Column - Contribution Form */}
              <div className="space-y-4">
                <Card className="w-full">
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                      <Users className="h-5 w-5" />
                      <span>Contribuir para Pool</span>
                    </CardTitle>
                    <CardDescription className="text-sm">
                      Escolha um pool e contribua para ganhar rendimentos e proteção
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
                      selectedPool={selectedPool}
                      setSelectedPool={setSelectedPool}
                      pools={pools}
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
                          <span>Contribuir Agora</span>
                        </>
                      )}
                    </Button>
                  </CardFooter>
                </Card>
              </div>

              {/* Right Column - Details */}
              <div className="space-y-4">
                <YieldDetailsCard yieldDetails={yieldDetails} />
                
                {/* Pool Status Overview */}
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
                    Solicite compensação por perdas cobertas
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ClaimsManagement />
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="governance" className="mt-4">
            <GovernancePanel />
          </TabsContent>
          
          <TabsContent value="analytics" className="mt-4">
            <PoolAnalytics />
          </TabsContent>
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
