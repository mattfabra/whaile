
import React from "react";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Shield, Calendar, AlertCircle, Laptop, Users } from "lucide-react";
import { useInsurance } from "@/hooks/useInsurance";
import { formatDistanceToNow, format, differenceInDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { riskTypeNames } from "@/services/insurance/types";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const InsurancePositionsList = () => {
  const { 
    policies, 
    contributions,
    loadingPolicies, 
    loadingContributions,
    cancelPolicy, 
    withdrawContribution,
    isDemoMode 
  } = useInsurance();
  
  const handleCancelPolicy = async (policyId: string) => {
    await cancelPolicy(policyId);
  };
  
  const handleWithdrawContribution = async (contributionId: string, amount: number) => {
    await withdrawContribution(contributionId, amount);
  };
  
  // Calculate accumulated rewards based on time and APY
  const calculateRewards = (contribution) => {
    const startDate = new Date(contribution.startDate);
    const currentDate = new Date();
    
    // Calculate days elapsed
    const daysElapsed = differenceInDays(currentDate, startDate);
    
    // Calculate rewards: principal * (APY/365) * days
    const dailyRate = contribution.apy / 100 / 365;
    const rewards = contribution.amount * dailyRate * daysElapsed;
    
    return rewards;
  };
  
  const isPolicyCancelable = (startDate: string, endDate: string) => {
    const now = new Date();
    const policyStartDate = new Date(startDate);
    const policyEndDate = new Date(endDate);
    
    // Policy can be canceled before it starts
    if (now < policyStartDate) return true;
    
    // Or after 7 days from start date
    const sevenDaysAfterStart = new Date(policyStartDate);
    sevenDaysAfterStart.setDate(sevenDaysAfterStart.getDate() + 7);
    
    return now >= sevenDaysAfterStart && now < policyEndDate;
  };
  
  const getTimeRemaining = (endDate: string) => {
    const now = new Date();
    const end = new Date(endDate);
    
    if (now > end) return "Expirada";
    
    return formatDistanceToNow(end, {
      addSuffix: true,
      locale: ptBR
    });
  };
  
  const getContributionDuration = (startDate: string) => {
    const start = new Date(startDate);
    return formatDistanceToNow(start, { locale: ptBR });
  };
  
  const getPolicyTypeName = (type: string) => {
    switch (type) {
      case 'blockchain': return 'Blockchain Insurance';
      case 'p2p': return 'P2P Insurance';
      case 'fullCoverage': return 'Full Coverage Pack';
      default: return type;
    }
  };
  
  if (loadingPolicies && loadingContributions) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Minhas Posições de Seguro
          </CardTitle>
        </CardHeader>
        <CardContent className="h-40 flex justify-center items-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </CardContent>
      </Card>
    );
  }
  
  if ((!policies || policies.length === 0) && (!contributions || contributions.length === 0)) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Minhas Posições de Seguro
            {isDemoMode && (
              <Badge variant="outline" className="ml-2 text-xs bg-yellow-100 text-yellow-800">
                Modo Demo
              </Badge>
            )}
          </CardTitle>
          <CardDescription>
            Você ainda não possui nenhuma posição de seguro ativa.
          </CardDescription>
        </CardHeader>
        <CardContent className="h-40 flex flex-col justify-center items-center text-center p-6">
          <AlertCircle className="h-10 w-10 text-muted-foreground mb-4 opacity-50" />
          <p className="text-muted-foreground">
            Proteja seus ativos adquirindo um seguro para suas operações em blockchain.
          </p>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Minhas Posições de Seguro
          {isDemoMode && (
            <Badge variant="outline" className="ml-2 text-xs bg-yellow-100 text-yellow-800">
              <Laptop className="h-3 w-3 mr-1" />
              Modo Demo
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Total de {policies.length + contributions.length} 
          {policies.length + contributions.length === 1 ? ' posição ativa' : ' posições ativas'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="insurance">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="insurance">
              <Shield className="h-4 w-4 mr-2" />
              Apólices ({policies.length})
            </TabsTrigger>
            <TabsTrigger value="contributions">
              <Users className="h-4 w-4 mr-2" />
              Contribuições ({contributions.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="insurance">
            {policies.length > 0 ? (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Cobertura</TableHead>
                      <TableHead>Detalhes</TableHead>
                      <TableHead>Expira</TableHead>
                      <TableHead className="w-[100px]">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {policies.map((policy) => (
                      <TableRow key={policy.id}>
                        <TableCell className="font-medium">
                          {getPolicyTypeName(policy.type)}
                        </TableCell>
                        <TableCell>${policy.coverageAmount.toLocaleString()}</TableCell>
                        <TableCell>
                          {policy.type === 'blockchain' ? (
                            <>Risco: {riskTypeNames[policy.riskType]}</>
                          ) : policy.type === 'fullCoverage' ? (
                            <>Cobertura completa</>
                          ) : (
                            <>P2P Insurance</>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>{getTimeRemaining(policy.endDate)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {isPolicyCancelable(policy.startDate, policy.endDate) && policy.active ? (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleCancelPolicy(policy.id)}
                            >
                              Cancelar
                            </Button>
                          ) : policy.active ? (
                            <span className="text-xs text-muted-foreground">Não cancelável</span>
                          ) : (
                            <span className="text-xs text-red-500">Inativa</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center p-4 text-muted-foreground">
                <p>Você não possui apólices de seguro ativas</p>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="contributions">
            {contributions.length > 0 ? (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pool</TableHead>
                      <TableHead>Contribuição</TableHead>
                      <TableHead>Participação</TableHead>
                      <TableHead>Rendimento</TableHead>
                      <TableHead className="w-[100px]">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {contributions.map((contribution) => {
                      const rewards = calculateRewards(contribution);
                      return (
                        <TableRow key={contribution.id}>
                          <TableCell className="font-medium">
                            {contribution.poolId === 'pool-1' ? 'DeFi Coverage Pool' :
                             contribution.poolId === 'pool-2' ? 'Exchange Insolvency Protection' :
                             contribution.poolId === 'pool-3' ? 'Private Key Loss Coverage' : 
                             contribution.poolId}
                          </TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{contribution.amount} {contribution.token}</div>
                              <div className="text-xs text-muted-foreground">Ativo há {getContributionDuration(contribution.startDate)}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-xs">
                              <div className="font-medium">{contribution.poolShare.toFixed(2)}%</div>
                              <div className="text-muted-foreground">APY {contribution.apy}%</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-green-600">
                              +{rewards.toFixed(2)} {contribution.token}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleWithdrawContribution(contribution.id, contribution.amount)}
                            >
                              Resgatar
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center p-4 text-muted-foreground">
                <p>Você não possui contribuições para pools de seguro</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
        
        <div className="text-xs text-muted-foreground mt-4">
          <p>
            <strong>Nota:</strong> Apólices só podem ser canceladas antes do início ou após 7 dias de ativação. 
            O reembolso é proporcional ao tempo restante.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
