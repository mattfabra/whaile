import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Vote, Users, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useOnchainGovernance } from '@/hooks/useOnchainGovernance';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNetwork } from '@/contexts/NetworkContext';
import { ProposalCreationForm } from '@/components/governance/ProposalCreationForm';
import { DelegationPanel } from '@/components/governance/DelegationPanel';
import { ProposalState } from '@/services/contracts/governanceContractService';

const Governance = () => {
  const navigate = useNavigate();
  const { signer, address, isConnected } = useUnifiedWallet();
  const { currentNetwork, provider } = useNetwork();
  const chainId = currentNetwork.chainId;

  const {
    proposals,
    params,
    votingPower,
    delegate,
    isLoading,
    isInitialized,
    createProposal,
    delegateVotes,
    canCreateProposal
  } = useOnchainGovernance(provider, signer, address, chainId);

  const [activeTab, setActiveTab] = useState('proposals');

  const handleBack = () => {
    navigate(-1);
  };

  if (!isConnected) {
    return (
      <div className="container mx-auto p-4 pb-20">
        <Button variant="ghost" onClick={handleBack} className="mb-6" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar
        </Button>

        <Card className="p-8 text-center">
          <Vote className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-2xl font-bold mb-4">Conecte sua Carteira</h2>
          <p className="text-muted-foreground mb-6">
            Você precisa conectar uma carteira para participar do sistema de governance on-chain.
          </p>
          <Button onClick={() => navigate('/wallet')}>
            Conectar Carteira
          </Button>
        </Card>
      </div>
    );
  }

  if (!isInitialized) {
    return (
      <div className="container mx-auto p-4 pb-20">
        <Button variant="ghost" onClick={handleBack} className="mb-6" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar
        </Button>

        <Card className="p-8 text-center">
          <Vote className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-2xl font-bold mb-4">Network não suportada</h2>
          <p className="text-muted-foreground">
            O sistema de governance não está disponível nesta network. 
            Por favor, mude para Sepolia Testnet ou Ethereum Mainnet.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button variant="ghost" onClick={handleBack} className="mb-6" size="sm">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <div className="space-y-8">
        {/* Header Stats */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className="p-6">
            <div className="text-sm text-muted-foreground mb-2">Propostas Ativas</div>
            <div className="text-3xl font-bold text-foreground">
              {proposals.filter(p => p.state === ProposalState.Active).length}
            </div>
          </Card>

          <Card className="p-6">
            <div className="text-sm text-muted-foreground mb-2">Seu Voting Power</div>
            <div className="text-3xl font-bold text-primary">
              {parseFloat(votingPower).toFixed(2)} WHAI
            </div>
          </Card>

          <Card className="p-6">
            <div className="text-sm text-muted-foreground mb-2">Threshold</div>
            <div className="text-3xl font-bold text-accent">
              {params ? parseFloat(params.proposalThreshold).toFixed(0) : '-'} WHAI
            </div>
          </Card>

          <Card className="p-6">
            <div className="text-sm text-muted-foreground mb-2">Quorum</div>
            <div className="text-3xl font-bold text-foreground">
              {params ? parseFloat(params.quorum).toFixed(0) : '-'} WHAI
            </div>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="proposals">
              <Vote className="h-4 w-4 mr-2" />
              Propostas
            </TabsTrigger>
            <TabsTrigger value="create">
              <Plus className="h-4 w-4 mr-2" />
              Criar Proposta
            </TabsTrigger>
            <TabsTrigger value="delegation">
              <Users className="h-4 w-4 mr-2" />
              Delegação
            </TabsTrigger>
          </TabsList>

          <TabsContent value="proposals" className="mt-6">
            <div className="space-y-4">
              {proposals.length === 0 ? (
                <Card className="p-8 text-center">
                  <Vote className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">Nenhuma Proposta Ainda</h3>
                  <p className="text-muted-foreground mb-4">
                    Seja o primeiro a criar uma proposta de governance!
                  </p>
                  {canCreateProposal() && (
                    <Button onClick={() => setActiveTab('create')}>
                      <Plus className="h-4 w-4 mr-2" />
                      Criar Primeira Proposta
                    </Button>
                  )}
                </Card>
              ) : (
                <div className="grid gap-4">
                  {proposals.map((proposal) => (
                    <Card key={proposal.id} className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="text-lg font-semibold">{proposal.title}</h3>
                          <p className="text-sm text-muted-foreground">{proposal.description}</p>
                        </div>
                        <Badge>{proposal.state}</Badge>
                      </div>

                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">A Favor:</span>
                          <span className="ml-2 font-semibold text-green-600">
                            {parseFloat(proposal.forVotes).toFixed(2)}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Contra:</span>
                          <span className="ml-2 font-semibold text-red-600">
                            {parseFloat(proposal.againstVotes).toFixed(2)}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Abstenção:</span>
                          <span className="ml-2 font-semibold">
                            {parseFloat(proposal.abstainVotes).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="create" className="mt-6">
            <ProposalCreationForm
              onSubmit={createProposal}
              isLoading={isLoading}
              votingPower={votingPower}
              threshold={params?.proposalThreshold || '0'}
            />
          </TabsContent>

          <TabsContent value="delegation" className="mt-6">
            <DelegationPanel
              address={address}
              currentDelegate={delegate}
              votingPower={votingPower}
              onDelegate={delegateVotes}
              isLoading={isLoading}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Governance;
