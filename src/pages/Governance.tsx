import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Vote, TrendingUp, Users, FileText } from 'lucide-react';
import { useGovernance } from '@/hooks/useGovernance';
import { ProposalCard } from '@/components/governance/ProposalCard';
import { CreateProposalModal } from '@/components/governance/CreateProposalModal';
import { VotingPowerCard } from '@/components/governance/VotingPowerCard';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';

const Governance: React.FC = () => {
  const { address } = useUnifiedWallet();
  const {
    proposals,
    votingPower,
    loading,
    createProposal,
    castVote,
    delegateVotes,
    executeProposal,
    getProposalState
  } = useGovernance();

  const activeProposals = proposals.filter(p => getProposalState(p) === 'Active');
  const closedProposals = proposals.filter(p => getProposalState(p) !== 'Active');

  const totalVotingPower = proposals.reduce((sum, p) => 
    sum + Number(p.votesFor) + Number(p.votesAgainst) + Number(p.votesAbstain), 0
  );

  const handleCreateProposal = async (title: string, description: string) => {
    await createProposal(title, description, []);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Vote className="h-8 w-8" />
            Governance
          </h1>
          <p className="text-muted-foreground mt-2">
            Participate in protocol governance and shape the future of the platform
          </p>
        </div>
        <CreateProposalModal 
          onCreateProposal={handleCreateProposal}
          disabled={!address || !votingPower}
        />
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Active Proposals</CardDescription>
            <CardTitle className="text-3xl">{activeProposals.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-sm text-muted-foreground">
              <FileText className="h-4 w-4 mr-1" />
              {proposals.length} total
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total Voting Power</CardDescription>
            <CardTitle className="text-3xl">
              {(totalVotingPower / 1000).toFixed(0)}K
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-sm text-green-600">
              <TrendingUp className="h-4 w-4 mr-1" />
              Active governance
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Your Voting Power</CardDescription>
            <CardTitle className="text-3xl">
              {votingPower ? Number(votingPower.votes).toLocaleString() : '0'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-sm text-muted-foreground">
              <Users className="h-4 w-4 mr-1" />
              {address ? 'Connected' : 'Not connected'}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Participation Rate</CardDescription>
            <CardTitle className="text-3xl">
              {proposals.length > 0 ? '68%' : '0%'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-sm text-blue-600">
              <Vote className="h-4 w-4 mr-1" />
              High engagement
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="active">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="active">
                Active Proposals ({activeProposals.length})
              </TabsTrigger>
              <TabsTrigger value="closed">
                Closed ({closedProposals.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="active" className="space-y-4 mt-6">
              {activeProposals.length === 0 ? (
                <Card>
                  <CardContent className="pt-6 text-center">
                    <p className="text-muted-foreground">No active proposals</p>
                  </CardContent>
                </Card>
              ) : (
                activeProposals.map(proposal => (
                  <ProposalCard
                    key={proposal.id}
                    proposal={proposal}
                    state={getProposalState(proposal)}
                    onVote={castVote}
                    onExecute={executeProposal}
                  />
                ))
              )}
            </TabsContent>

            <TabsContent value="closed" className="space-y-4 mt-6">
              {closedProposals.length === 0 ? (
                <Card>
                  <CardContent className="pt-6 text-center">
                    <p className="text-muted-foreground">No closed proposals</p>
                  </CardContent>
                </Card>
              ) : (
                closedProposals.map(proposal => (
                  <ProposalCard
                    key={proposal.id}
                    proposal={proposal}
                    state={getProposalState(proposal)}
                    onVote={castVote}
                    onExecute={executeProposal}
                  />
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {votingPower && (
            <VotingPowerCard
              votingPower={votingPower}
              onDelegate={delegateVotes}
            />
          )}

          <Card>
            <CardHeader>
              <CardTitle>How to Participate</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <Badge variant="outline">1</Badge>
                  Hold Governance Tokens
                </h4>
                <p className="text-sm text-muted-foreground">
                  Your voting power is determined by your token balance
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <Badge variant="outline">2</Badge>
                  Delegate or Vote
                </h4>
                <p className="text-sm text-muted-foreground">
                  Cast votes directly or delegate to trusted addresses
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-medium flex items-center gap-2">
                  <Badge variant="outline">3</Badge>
                  Create Proposals
                </h4>
                <p className="text-sm text-muted-foreground">
                  Submit proposals to improve the protocol
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Governance;
