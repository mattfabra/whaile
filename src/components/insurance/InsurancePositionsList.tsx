
import React, { useState } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Shield,
  Calendar,
  DollarSign,
  FileCheck,
  Users,
  AlertTriangle,
  Eye,
  X,
} from "lucide-react";
import { format } from 'date-fns';
import { Badge } from "@/components/ui/badge";
import { useInsurance } from "@/contexts/InsuranceContext";
import { 
  InsurancePolicy, 
  InsuranceContribution, 
  riskTypeNames 
} from '@/services/insurance/types';
import { Separator } from "@/components/ui/separator";

export const InsurancePositionsList: React.FC = () => {
  const {
    policies,
    contributions,
    loadingPolicies,
    loadingContributions,
    cancelPolicy,
    withdrawContribution,
    createClaim
  } = useInsurance();
  
  const [selectedPolicy, setSelectedPolicy] = useState<InsurancePolicy | null>(null);
  const [selectedContribution, setSelectedContribution] = useState<InsuranceContribution | null>(null);
  const [claimDialogOpen, setClaimDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState<string>('');
  const [claimAmount, setClaimAmount] = useState<string>('');
  const [claimReason, setClaimReason] = useState<string>('');
  const [claimEvidence, setClaimEvidence] = useState<string>('');
  
  if (loadingPolicies || loadingContributions) {
    return (
      <div className="flex justify-center items-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }
  
  // Combined positions (policies and contributions)
  const hasPositions = policies.length > 0 || contributions.length > 0;
  
  const handleCancelPolicy = async () => {
    if (selectedPolicy) {
      const success = await cancelPolicy(selectedPolicy.id);
      if (success) {
        setCancelDialogOpen(false);
      }
    }
  };
  
  const handleWithdrawContribution = async () => {
    if (selectedContribution && withdrawAmount) {
      const amount = parseFloat(withdrawAmount);
      if (!isNaN(amount)) {
        const success = await withdrawContribution(selectedContribution.id, amount);
        if (success) {
          setWithdrawDialogOpen(false);
          setWithdrawAmount('');
        }
      }
    }
  };
  
  const handleCreateClaim = async () => {
    if (selectedPolicy && claimAmount && claimReason) {
      const amount = parseFloat(claimAmount);
      if (!isNaN(amount)) {
        const result = await createClaim(
          selectedPolicy.id,
          amount,
          claimReason,
          claimEvidence
        );
        
        if (result) {
          setClaimDialogOpen(false);
          setClaimAmount('');
          setClaimReason('');
          setClaimEvidence('');
        }
      }
    }
  };
  
  if (!hasPositions) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Minhas Posições de Seguro</CardTitle>
          <CardDescription>
            Você não possui nenhuma posição de seguro no momento.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center p-6">
          <div className="text-center">
            <Shield className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-70" />
            <h3 className="font-medium text-lg mb-2">Sem posições ativas</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Explore nossas opções de seguro para proteger seus ativos digitais.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <>
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Minhas Posições de Seguro</CardTitle>
          <CardDescription>
            Gerencie suas apólices e participações em pools de seguro
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full">
            {policies.length > 0 && (
              <AccordionItem value="policies">
                <AccordionTrigger>Apólices ({policies.length})</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4">
                    {policies.map(policy => (
                      <Card key={policy.id} className="overflow-hidden">
                        <CardHeader className="bg-muted/30 py-3">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <Shield className="h-5 w-5 text-primary" />
                              <h3 className="font-medium">
                                {policy.type === 'blockchain' ? 'Blockchain Insurance' : 
                                 policy.type === 'p2p' ? 'P2P Insurance' : 'Full Coverage Pack'}
                              </h3>
                            </div>
                            <Badge variant={policy.active ? "default" : "outline"}>
                              {policy.active ? "Ativo" : "Inativo"}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="flex items-center gap-2">
                              <DollarSign className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">Valor: ${policy.coverageAmount.toLocaleString()}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <FileCheck className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">Tipo: {riskTypeNames[policy.riskType]}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">
                                Inicio: {format(new Date(policy.startDate), 'dd/MM/yyyy')}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">
                                Fim: {format(new Date(policy.endDate), 'dd/MM/yyyy')}
                              </span>
                            </div>
                          </div>
                        </CardContent>
                        <CardFooter className="flex justify-between bg-muted/10 pt-3">
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => {
                                setSelectedPolicy(policy);
                                setClaimDialogOpen(true);
                              }}
                            >
                              <AlertTriangle className="h-4 w-4 mr-1" />
                              Reportar Sinistro
                            </Button>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => alert(`NFT ID: ${policy.nftId}`)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              Ver NFT
                            </Button>
                          </div>
                          {policy.active && (
                            <Button 
                              size="sm" 
                              variant="destructive"
                              onClick={() => {
                                setSelectedPolicy(policy);
                                setCancelDialogOpen(true);
                              }}
                            >
                              <X className="h-4 w-4 mr-1" />
                              Cancelar
                            </Button>
                          )}
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}
            
            {contributions.length > 0 && (
              <AccordionItem value="contributions">
                <AccordionTrigger>Contribuições em Pools ({contributions.length})</AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-4">
                    {contributions.map(contribution => (
                      <Card key={contribution.id} className="overflow-hidden">
                        <CardHeader className="bg-muted/30 py-3">
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                              <Users className="h-5 w-5 text-primary" />
                              <h3 className="font-medium">Pool P2P: {contribution.poolId}</h3>
                            </div>
                            <Badge>Ativo</Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="flex items-center gap-2">
                              <DollarSign className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">Valor: ${contribution.amount.toLocaleString()} {contribution.token}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <FileCheck className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">APY: {contribution.apy.toFixed(1)}%</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">
                                Data: {format(new Date(contribution.startDate), 'dd/MM/yyyy')}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">
                                Pool Share: {contribution.poolShare.toFixed(2)}%
                              </span>
                            </div>
                          </div>
                          
                          <div className="mt-4">
                            <div className="flex justify-between text-sm mb-1">
                              <span>Rendimentos acumulados</span>
                              <span className="font-medium">${contribution.rewards.toFixed(2)}</span>
                            </div>
                          </div>
                        </CardContent>
                        <CardFooter className="flex justify-between bg-muted/10 pt-3">
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => alert(`Rendimentos reinvestidos: $${contribution.rewards.toFixed(2)}`)}
                          >
                            Reinvestir Rendimentos
                          </Button>
                          <Button 
                            size="sm" 
                            variant="secondary"
                            onClick={() => {
                              setSelectedContribution(contribution);
                              setWithdrawDialogOpen(true);
                            }}
                          >
                            Retirar
                          </Button>
                        </CardFooter>
                      </Card>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}
          </Accordion>
        </CardContent>
      </Card>
      
      {/* Dialog for claim creation */}
      <Dialog open={claimDialogOpen} onOpenChange={setClaimDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Reportar Sinistro</DialogTitle>
            <DialogDescription>
              Preencha os dados abaixo para reportar um sinistro para sua apólice
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Valor do Sinistro (USD)</label>
              <input
                type="number"
                value={claimAmount}
                onChange={(e) => setClaimAmount(e.target.value)}
                className="w-full p-2 border rounded-md"
                placeholder="Digite o valor reclamado"
                max={selectedPolicy?.coverageAmount}
              />
              <p className="text-xs text-muted-foreground">
                Máximo: ${selectedPolicy?.coverageAmount.toLocaleString()}
              </p>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Motivo</label>
              <textarea
                value={claimReason}
                onChange={(e) => setClaimReason(e.target.value)}
                className="w-full p-2 border rounded-md h-24"
                placeholder="Descreva o motivo do sinistro"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Evidência (opcional)</label>
              <input
                type="text"
                value={claimEvidence}
                onChange={(e) => setClaimEvidence(e.target.value)}
                className="w-full p-2 border rounded-md"
                placeholder="Link para documentos ou evidências"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClaimDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateClaim}>Enviar Sinistro</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Dialog for policy cancellation */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Cancelar Apólice</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja cancelar esta apólice?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm mb-4">
              O reembolso será calculado proporcionalmente ao tempo restante de cobertura.
              Lembre-se que após o cancelamento, você não terá mais a proteção oferecida.
            </p>
            <Separator />
            <div className="mt-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span>Apólice</span>
                <span>{selectedPolicy?.type === 'blockchain' ? 'Blockchain Insurance' : 
                       selectedPolicy?.type === 'p2p' ? 'P2P Insurance' : 'Full Coverage Pack'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Valor da cobertura</span>
                <span>${selectedPolicy?.coverageAmount.toLocaleString()}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>Voltar</Button>
            <Button variant="destructive" onClick={handleCancelPolicy}>Confirmar Cancelamento</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Dialog for contribution withdrawal */}
      <Dialog open={withdrawDialogOpen} onOpenChange={setWithdrawDialogOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Retirar do Pool</DialogTitle>
            <DialogDescription>
              Quanto você deseja retirar do pool P2P?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Valor para retirada ({selectedContribution?.token})</label>
              <input
                type="number"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                className="w-full p-2 border rounded-md"
                placeholder="Digite o valor"
                max={selectedContribution?.amount}
              />
              <p className="text-xs text-muted-foreground">
                Máximo disponível: ${selectedContribution?.amount.toLocaleString()} {selectedContribution?.token}
              </p>
            </div>
            <div className="bg-muted/30 p-3 rounded-md">
              <div className="flex justify-between text-sm">
                <span>Contribuição atual</span>
                <span>${selectedContribution?.amount.toLocaleString()} {selectedContribution?.token}</span>
              </div>
              <div className="flex justify-between text-sm mt-1">
                <span>APY</span>
                <span>{selectedContribution?.apy.toFixed(1)}%</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setWithdrawDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleWithdrawContribution}>Confirmar Retirada</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
