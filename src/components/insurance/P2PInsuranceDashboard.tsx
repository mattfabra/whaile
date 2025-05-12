
import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useP2PInsurance } from '@/services/insurance/p2pInsuranceService';
import { useInsurancePools } from '@/hooks/useInsurancePools';
import { InsurancePool, InsuranceContribution, InsurancePolicy, InsuranceClaim } from '@/services/crypto/types';
import { Shield, TrendingUp, FileText, AlertTriangle, Check, X, Info } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useIsMobile } from '@/hooks/use-mobile';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export const P2PInsuranceDashboard = () => {
  const p2pInsurance = useP2PInsurance();
  const { contributions, policies, claims, loading, contributeToPool, createPolicy, createClaim, claimRewards } = useInsurancePools();
  const isMobile = useIsMobile();
  
  const [pools, setPools] = useState<InsurancePool[]>([]);
  const [selectedPool, setSelectedPool] = useState<InsurancePool | null>(null);
  const [showContributeDialog, setShowContributeDialog] = useState(false);
  const [showClaimDialog, setShowClaimDialog] = useState(false);
  const [showRewardsDialog, setShowRewardsDialog] = useState(false);
  
  const [contributionAmount, setContributionAmount] = useState('');
  const [selectedToken, setSelectedToken] = useState('USDC');
  const [selectedPolicy, setSelectedPolicy] = useState<InsurancePolicy | null>(null);
  const [claimAmount, setClaimAmount] = useState('');
  const [claimReason, setClaimReason] = useState('');
  const [claimEvidence, setClaimEvidence] = useState('');
  const [selectedContribution, setSelectedContribution] = useState<InsuranceContribution | null>(null);

  // Carregar pools
  useEffect(() => {
    const loadPools = async () => {
      const poolsData = await p2pInsurance.getPools();
      setPools(poolsData);
    };
    
    loadPools();
  }, []);
  
  // Calcular estatísticas
  const totalContribution = contributions.reduce((sum, contrib) => sum + contrib.amount, 0);
  const totalCoverage = policies.reduce((sum, policy) => sum + policy.coverageAmount, 0);
  const pendingClaims = claims.filter(claim => claim.status === 'pending' || claim.status === 'voting').length;
  const totalRewards = contributions.reduce((sum, contrib) => sum + contrib.rewards, 0);
  
  // Lidar com a contribuição
  const handleContribute = async () => {
    if (!selectedPool || !contributionAmount || isNaN(Number(contributionAmount)) || Number(contributionAmount) <= 0) return;
    
    const amount = Number(contributionAmount);
    const result = await contributeToPool(selectedPool.id, amount, selectedToken);
    
    if (result) {
      setShowContributeDialog(false);
      setContributionAmount('');
    }
  };
  
  // Lidar com a criação de sinistro
  const handleCreateClaim = async () => {
    if (!selectedPolicy || !claimAmount || isNaN(Number(claimAmount)) || Number(claimAmount) <= 0) return;
    
    const amount = Number(claimAmount);
    const result = await createClaim(
      selectedPolicy.id,
      amount,
      claimReason,
      claimEvidence
    );
    
    if (result) {
      setShowClaimDialog(false);
      setClaimAmount('');
      setClaimReason('');
      setClaimEvidence('');
    }
  };
  
  // Lidar com reivindicação de recompensas
  const handleClaimRewards = async () => {
    if (!selectedContribution) return;
    
    const rewards = await claimRewards(selectedContribution.id);
    
    if (rewards > 0) {
      setShowRewardsDialog(false);
    }
  };
  
  // Renderizar o status do sinistro
  const renderClaimStatus = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="flex items-center gap-1"><Info className="h-3 w-3" /> Pendente</Badge>;
      case 'voting':
        return <Badge variant="secondary" className="flex items-center gap-1"><TrendingUp className="h-3 w-3" /> Em Votação</Badge>;
      case 'approved':
        return <Badge variant="success" className="flex items-center gap-1"><Check className="h-3 w-3" /> Aprovado</Badge>;
      case 'rejected':
        return <Badge variant="destructive" className="flex items-center gap-1"><X className="h-3 w-3" /> Rejeitado</Badge>;
      case 'paid':
        return <Badge variant="success" className="flex items-center gap-1"><Check className="h-3 w-3" /> Pago</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };
  
  return (
    <div className="space-y-6">
      {/* Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center">
                <Shield className="h-5 w-5 text-primary mr-2" />
                <span className="font-medium">Contribuições</span>
              </div>
              <span className="text-lg font-bold">{totalContribution.toFixed(2)}</span>
            </div>
            <Progress value={contributions.length > 0 ? 100 : 0} className="h-1" />
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center">
                <FileText className="h-5 w-5 text-amber-500 mr-2" />
                <span className="font-medium">Apólices</span>
              </div>
              <span className="text-lg font-bold">{policies.length}</span>
            </div>
            <Progress value={policies.length > 0 ? 100 : 0} className="h-1" />
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center">
                <AlertTriangle className="h-5 w-5 text-orange-500 mr-2" />
                <span className="font-medium">Sinistros</span>
              </div>
              <span className="text-lg font-bold">{pendingClaims}/{claims.length}</span>
            </div>
            <Progress value={claims.length > 0 ? (pendingClaims / claims.length) * 100 : 0} className="h-1" />
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center">
                <TrendingUp className="h-5 w-5 text-success mr-2" />
                <span className="font-medium">Recompensas</span>
              </div>
              <span className="text-lg font-bold">{totalRewards.toFixed(4)}</span>
            </div>
            <Progress value={totalRewards > 0 ? 100 : 0} className="h-1" />
          </CardContent>
        </Card>
      </div>
      
      {/* Conteúdo Principal */}
      <Tabs defaultValue="contributions" className="w-full">
        <TabsList className="grid grid-cols-3 mb-4">
          <TabsTrigger value="contributions">Contribuições</TabsTrigger>
          <TabsTrigger value="policies">Apólices</TabsTrigger>
          <TabsTrigger value="claims">Sinistros</TabsTrigger>
        </TabsList>
        
        {/* Contribuições */}
        <TabsContent value="contributions">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium">Minhas Contribuições</h3>
            <Button 
              onClick={() => {
                setShowContributeDialog(true);
                setSelectedPool(pools.length > 0 ? pools[0] : null);
              }} 
              disabled={pools.length === 0}
            >
              Nova Contribuição
            </Button>
          </div>
          
          <div className="space-y-4">
            {contributions.length === 0 ? (
              <Card className="p-6 text-center text-muted-foreground">
                <Shield className="h-8 w-8 mx-auto mb-3 text-muted-foreground/50" />
                <p>Você ainda não tem contribuições em pools de seguro.</p>
                <Button 
                  variant="outline" 
                  className="mt-4" 
                  onClick={() => {
                    setShowContributeDialog(true);
                    setSelectedPool(pools.length > 0 ? pools[0] : null);
                  }}
                  disabled={pools.length === 0}
                >
                  Contribuir Agora
                </Button>
              </Card>
            ) : (
              contributions.map(contribution => (
                <Card key={contribution.id} className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle>Pool {contribution.poolId.replace('pool-', '')}</CardTitle>
                        <CardDescription>Desde {new Date(contribution.startDate).toLocaleDateString()}</CardDescription>
                      </div>
                      <Badge variant="outline" className="text-primary">
                        {contribution.apy}% APY
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pb-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Valor</p>
                        <p className="font-medium">{contribution.amount} {contribution.token}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Participação</p>
                        <p className="font-medium">{contribution.poolShare.toFixed(4)}%</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Recompensas</p>
                        <p className="font-medium text-success">{contribution.rewards.toFixed(4)}</p>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-between pt-0">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => {
                        setSelectedContribution(contribution);
                        setShowRewardsDialog(true);
                      }}
                    >
                      Reclamar Recompensas
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                    >
                      Retirar
                    </Button>
                  </CardFooter>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
        
        {/* Apólices */}
        <TabsContent value="policies">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium">Minhas Apólices</h3>
          </div>
          
          <div className="space-y-4">
            {policies.length === 0 ? (
              <Card className="p-6 text-center text-muted-foreground">
                <FileText className="h-8 w-8 mx-auto mb-3 text-muted-foreground/50" />
                <p>Você ainda não tem apólices de seguro ativas.</p>
                <Button 
                  variant="outline" 
                  className="mt-4" 
                  onClick={() => {
                    // Redirecionar para a página de seguros
                  }}
                >
                  Comprar Seguro
                </Button>
              </Card>
            ) : (
              policies.map(policy => (
                <Card key={policy.id} className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle>Seguro {policy.riskType.replace('_', ' ')}</CardTitle>
                        <CardDescription>
                          {new Date(policy.startDate).toLocaleDateString()} - {new Date(policy.endDate).toLocaleDateString()}
                        </CardDescription>
                      </div>
                      <Badge variant={policy.active ? "success" : "destructive"}>
                        {policy.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pb-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Cobertura</p>
                        <p className="font-medium">${policy.coverageAmount.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Prêmio</p>
                        <p className="font-medium">${policy.premium.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Ativos Cobertos</p>
                        <p className="font-medium">{policy.coverageAssets.join(', ')}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Validade</p>
                        <Progress 
                          value={
                            policy.active ? 
                              ((new Date().getTime() - new Date(policy.startDate).getTime()) / 
                              (new Date(policy.endDate).getTime() - new Date(policy.startDate).getTime())) * 100 : 
                              100
                          } 
                          className="h-2 mt-2"
                        />
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-end pt-0">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      disabled={!policy.active}
                      onClick={() => {
                        setSelectedPolicy(policy);
                        setShowClaimDialog(true);
                      }}
                    >
                      Abrir Sinistro
                    </Button>
                  </CardFooter>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
        
        {/* Sinistros */}
        <TabsContent value="claims">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium">Meus Sinistros</h3>
          </div>
          
          <div className="space-y-4">
            {claims.length === 0 ? (
              <Card className="p-6 text-center text-muted-foreground">
                <AlertTriangle className="h-8 w-8 mx-auto mb-3 text-muted-foreground/50" />
                <p>Você ainda não abriu nenhum sinistro.</p>
              </Card>
            ) : (
              claims.map(claim => (
                <Card key={claim.id} className="overflow-hidden">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle>Sinistro #{claim.id.slice(-6)}</CardTitle>
                        <CardDescription>
                          Apólice: {claim.policyId.slice(-6)} • {new Date(claim.createdAt).toLocaleDateString()}
                        </CardDescription>
                      </div>
                      {renderClaimStatus(claim.status)}
                    </div>
                  </CardHeader>
                  <CardContent className="pb-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Valor Solicitado</p>
                        <p className="font-medium">${claim.amount.toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Motivo</p>
                        <p className="font-medium">{claim.reason || "Não especificado"}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-sm text-muted-foreground">Evidência</p>
                        <p className="text-sm truncate">{claim.evidence || "Não fornecida"}</p>
                      </div>
                    </div>
                    
                    {claim.status === 'voting' && (
                      <div className="mt-4 p-3 bg-muted rounded-md">
                        <p className="text-sm font-medium mb-2">Status da Votação</p>
                        <div className="flex justify-between mb-1">
                          <span className="text-xs">Aprovações: {claim.votes.filter(v => v.vote).length}</span>
                          <span className="text-xs">Rejeições: {claim.votes.filter(v => !v.vote).length}</span>
                        </div>
                        <Progress 
                          value={
                            claim.votes.length > 0 ? 
                              (claim.votes.filter(v => v.vote).length / claim.votes.length) * 100 : 
                              0
                          } 
                          className="h-2"
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
      
      {/* Dialog de Contribuição */}
      <Dialog open={showContributeDialog} onOpenChange={setShowContributeDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Contribuir para Pool de Seguro</DialogTitle>
            <DialogDescription>
              Forneça liquidez para o pool de seguro e ganhe recompensas.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="pool">Selecionar Pool</Label>
              <Select 
                value={selectedPool?.id} 
                onValueChange={(value) => setSelectedPool(pools.find(p => p.id === value) || null)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um pool" />
                </SelectTrigger>
                <SelectContent>
                  {pools.map(pool => (
                    <SelectItem key={pool.id} value={pool.id}>
                      {pool.name} ({pool.averageAPY}% APY)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="amount">Valor da Contribuição</Label>
              <Input 
                id="amount" 
                placeholder="Digite o valor" 
                type="number" 
                value={contributionAmount}
                onChange={(e) => setContributionAmount(e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="token">Token</Label>
              <Select value={selectedToken} onValueChange={setSelectedToken}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um token" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USDC">USDC</SelectItem>
                  <SelectItem value="ETH">ETH</SelectItem>
                  <SelectItem value="BTC">BTC</SelectItem>
                  <SelectItem value="DAI">DAI</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {selectedPool && (
              <div className="bg-muted p-3 rounded-md space-y-2 mt-4">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">APY Estimado</span>
                  <span className="text-sm font-medium">{selectedPool.averageAPY}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Valor do Pool</span>
                  <span className="text-sm font-medium">${selectedPool.totalValue.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Participação Estimada</span>
                  <span className="text-sm font-medium">
                    {contributionAmount && !isNaN(Number(contributionAmount))
                      ? ((Number(contributionAmount) / (selectedPool.totalValue + Number(contributionAmount))) * 100).toFixed(6)
                      : '0.000000'}%
                  </span>
                </div>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowContributeDialog(false)}>Cancelar</Button>
            <Button 
              onClick={handleContribute}
              disabled={!selectedPool || !contributionAmount || isNaN(Number(contributionAmount)) || Number(contributionAmount) <= 0}
            >
              Contribuir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Dialog de Criação de Sinistro */}
      <Dialog open={showClaimDialog} onOpenChange={setShowClaimDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Abrir Sinistro</DialogTitle>
            <DialogDescription>
              Preencha os detalhes do sinistro para sua apólice.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="policy">Apólice</Label>
              <Input 
                id="policy" 
                value={selectedPolicy ? `Apólice #${selectedPolicy.id.slice(-6)}` : ''} 
                disabled 
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="claimAmount">Valor do Sinistro</Label>
              <Input 
                id="claimAmount" 
                placeholder="Digite o valor" 
                type="number"
                value={claimAmount}
                onChange={(e) => setClaimAmount(e.target.value)}
                max={selectedPolicy?.coverageAmount}
              />
              {selectedPolicy && (
                <p className="text-xs text-muted-foreground">
                  Cobertura máxima: ${selectedPolicy.coverageAmount.toFixed(2)}
                </p>
              )}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="reason">Motivo</Label>
              <Select onValueChange={setClaimReason} value={claimReason}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um motivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="exchange_insolvency">Insolvência de Exchange</SelectItem>
                  <SelectItem value="smart_contract_exploit">Exploit de Smart Contract</SelectItem>
                  <SelectItem value="private_key_loss">Perda de Chave Privada</SelectItem>
                  <SelectItem value="trading_loss">Perda de Trading</SelectItem>
                  <SelectItem value="other">Outro Motivo</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="evidence">Evidência (Link ou Descrição)</Label>
              <Textarea 
                id="evidence" 
                placeholder="Forneça links ou detalhes como evidência" 
                value={claimEvidence}
                onChange={(e) => setClaimEvidence(e.target.value)}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowClaimDialog(false)}>Cancelar</Button>
            <Button 
              onClick={handleCreateClaim}
              disabled={
                !selectedPolicy || 
                !claimAmount || 
                isNaN(Number(claimAmount)) || 
                Number(claimAmount) <= 0 ||
                Number(claimAmount) > (selectedPolicy?.coverageAmount || 0) ||
                !claimReason
              }
            >
              Enviar Sinistro
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Dialog de Recompensas */}
      <Dialog open={showRewardsDialog} onOpenChange={setShowRewardsDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Reclamar Recompensas</DialogTitle>
            <DialogDescription>
              Receba suas recompensas por fornecer liquidez ao pool.
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            {selectedContribution && (
              <div className="space-y-4">
                <div className="bg-muted p-4 rounded-md space-y-3">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Pool</span>
                    <span>#{selectedContribution.poolId.slice(-6)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Sua Contribuição</span>
                    <span>{selectedContribution.amount} {selectedContribution.token}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">APY</span>
                    <span className="text-success">{selectedContribution.apy}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Recompensas Atuais</span>
                    <span className="text-success font-bold">{selectedContribution.rewards.toFixed(4)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tempo Ativo</span>
                    <span>
                      {Math.floor((new Date().getTime() - new Date(selectedContribution.startDate).getTime()) / (1000 * 60 * 60 * 24))} dias
                    </span>
                  </div>
                </div>
                
                <div className="text-center p-4">
                  <p className="text-sm text-muted-foreground mb-2">
                    Ao reclamar recompensas, você receberá os tokens diretamente na sua carteira.
                  </p>
                </div>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRewardsDialog(false)}>Cancelar</Button>
            <Button onClick={handleClaimRewards}>
              Reclamar Recompensas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
