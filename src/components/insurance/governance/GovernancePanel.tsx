
import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Vote, 
  Plus, 
  TrendingUp, 
  Users, 
  Clock,
  CheckCircle,
  AlertTriangle
} from "lucide-react";
import { CreateProposalDialog } from "./CreateProposalDialog";

interface Proposal {
  id: string;
  title: string;
  description: string;
  type: 'parameter' | 'upgrade' | 'treasury' | 'emergency';
  status: 'active' | 'passed' | 'rejected' | 'executed';
  votesFor: number;
  votesAgainst: number;
  totalVotes: number;
  endDate: string;
  proposer: string;
}

const mockProposals: Proposal[] = [
  {
    id: "prop-1",
    title: "Reduzir Taxa de Serviço para 0.5%",
    description: "Proposta para reduzir a taxa de serviço de 1% para 0.5% para incentivar mais participação.",
    type: "parameter",
    status: "active",
    votesFor: 1250000,
    votesAgainst: 340000,
    totalVotes: 1590000,
    endDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    proposer: "0x123...456"
  },
  {
    id: "prop-2",
    title: "Implementar Oracle de Preços Chainlink",
    description: "Integrar oráculos Chainlink para melhorar a precisão na avaliação de sinistros.",
    type: "upgrade",
    status: "passed",
    votesFor: 2100000,
    votesAgainst: 450000,
    totalVotes: 2550000,
    endDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
    proposer: "0x789...012"
  }
];

export const GovernancePanel = () => {
  const [showCreateProposal, setShowCreateProposal] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-blue-100 text-blue-800';
      case 'passed':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'executed':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'parameter':
        return <TrendingUp className="h-4 w-4" />;
      case 'upgrade':
        return <AlertTriangle className="h-4 w-4" />;
      case 'treasury':
        return <Users className="h-4 w-4" />;
      case 'emergency':
        return <AlertTriangle className="h-4 w-4 text-red-500" />;
      default:
        return <Vote className="h-4 w-4" />;
    }
  };

  const calculateVotePercentage = (votesFor: number, totalVotes: number) => {
    return totalVotes > 0 ? (votesFor / totalVotes) * 100 : 0;
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Vote className="h-5 w-5" />
            Governança do Protocolo
          </CardTitle>
          <Button 
            size="sm"
            onClick={() => setShowCreateProposal(true)}
            className="flex items-center gap-2 w-full sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            Nova Proposta
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="proposals">
          <TabsList className="w-full flex flex-wrap gap-2">
            <TabsTrigger value="proposals">Propostas</TabsTrigger>
            <TabsTrigger value="voting-power">Poder de Voto</TabsTrigger>
            <TabsTrigger value="history">Histórico</TabsTrigger>
          </TabsList>
          
          <TabsContent value="proposals">
            <div className="space-y-4">
              {mockProposals.map((proposal) => {
                const votePercentage = calculateVotePercentage(proposal.votesFor, proposal.totalVotes);
                
                return (
                  <div key={proposal.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2">
                        {getTypeIcon(proposal.type)}
                        <h3 className="font-medium">{proposal.title}</h3>
                      </div>
                      <Badge className={getStatusColor(proposal.status)}>
                        {proposal.status}
                      </Badge>
                    </div>
                    
                    <p className="hidden sm:block text-sm text-muted-foreground mb-3">
                      {proposal.description}
                    </p>
                    
                    <div className="space-y-2 mb-3">
                      <div className="flex justify-between text-sm">
                        <span>A favor: {proposal.votesFor.toLocaleString()}</span>
                        <span>Contra: {proposal.votesAgainst.toLocaleString()}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-500 h-2 rounded-full"
                          style={{ width: `${votePercentage}%` }}
                        />
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {votePercentage.toFixed(1)}% a favor
                      </div>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        {proposal.status === 'active' ? (
                          <span>Termina em {new Date(proposal.endDate).toLocaleDateString('pt-BR')}</span>
                        ) : (
                          <span>Encerrada em {new Date(proposal.endDate).toLocaleDateString('pt-BR')}</span>
                        )}
                      </div>
                      {proposal.status === 'active' && (
                        <div className="flex gap-2 w-full sm:w-auto">
                          <Button size="sm" variant="outline" className="w-full sm:w-auto">
                            Votar Contra
                          </Button>
                          <Button size="sm" className="w-full sm:w-auto">
                            Votar A Favor
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>
          
          <TabsContent value="voting-power">
            <div className="space-y-4">
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Seu Poder de Voto</p>
                      <p className="text-2xl font-bold">25,430 votes</p>
                    </div>
                    <Users className="h-8 w-8 text-blue-500" />
                  </div>
                </CardContent>
              </Card>
              
              <div className="text-sm text-muted-foreground space-y-2">
                <p><strong>Como funciona:</strong></p>
                <ul className="space-y-1 ml-4">
                  <li>• Seu poder de voto é baseado na sua participação nos pools</li>
                  <li>• 1 USD contribuído = 1 voto</li>
                  <li>• Contribuições com lock-up maior têm multiplicadores</li>
                  <li>• Participação ativa aumenta o peso do voto</li>
                </ul>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="history">
            <div className="space-y-4">
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Histórico de votações</p>
                <p className="text-sm">Suas participações anteriores em votações aparecerão aqui</p>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <CreateProposalDialog
          open={showCreateProposal}
          onOpenChange={setShowCreateProposal}
        />
      </CardContent>
    </Card>
  );
};
