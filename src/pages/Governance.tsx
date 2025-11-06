import React, { useState } from "react";
import { useOnchainGovernance } from "@/hooks/useOnchainGovernance";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { GovernanceStats } from "@/components/governance/GovernanceStats";
import { ProposalList } from "@/components/governance/ProposalList";
import { ProposalCreationForm } from "@/components/governance/ProposalCreationForm";
import { DelegationPanel } from "@/components/governance/DelegationPanel";
import { VotingInterface } from "@/components/governance/VotingInterface";
import { Wallet, Vote, Users, PlusCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";

export default function Governance() {
  const {
    proposals,
    votingPower,
    governanceParams,
    currentDelegate,
    loading,
    createProposal,
    castVote,
    delegateVotes,
    queueProposal,
    executeProposal,
  } = useOnchainGovernance();

  const [selectedProposal, setSelectedProposal] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("proposals");

  const handleCreateProposal = async (data: {
    title: string;
    description: string;
    actions: any[];
  }) => {
    try {
      const proposalId = await createProposal(
        data.title,
        data.description,
        data.actions
      );
      if (proposalId) {
        toast({
          title: "Proposal Created",
          description: "Your proposal has been submitted successfully.",
        });
        setActiveTab("proposals");
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create proposal.",
        variant: "destructive",
      });
    }
  };

  const handleVote = async (proposalId: string, support: 0 | 1 | 2) => {
    try {
      await castVote(proposalId, support);
      toast({
        title: "Vote Cast",
        description: "Your vote has been recorded.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to cast vote.",
        variant: "destructive",
      });
    }
  };

  const handleDelegate = async (delegatee: string) => {
    try {
      await delegateVotes(delegatee);
      toast({
        title: "Delegation Successful",
        description: "Your voting power has been delegated.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delegate votes.",
        variant: "destructive",
      });
    }
  };

  const handleExecute = async (proposalId: string) => {
    try {
      await executeProposal(proposalId);
      toast({
        title: "Proposal Executed",
        description: "The proposal has been executed successfully.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to execute proposal.",
        variant: "destructive",
      });
    }
  };

  const selectedProposalData = proposals.find((p) => p.id === selectedProposal);

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold mb-2">Governance</h1>
          <p className="text-muted-foreground">
            Participate in protocol governance and shape the future of WhAiLe
          </p>
        </div>
        <Button onClick={() => setActiveTab("create")} size="lg">
          <PlusCircle className="mr-2 h-5 w-5" />
          Create Proposal
        </Button>
      </div>

      <GovernanceStats
        proposals={proposals}
        votingPower={votingPower}
        governanceParams={governanceParams}
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="proposals" className="gap-2">
            <Vote className="h-4 w-4" />
            Proposals
          </TabsTrigger>
          <TabsTrigger value="create" className="gap-2">
            <PlusCircle className="h-4 w-4" />
            Create
          </TabsTrigger>
          <TabsTrigger value="delegate" className="gap-2">
            <Users className="h-4 w-4" />
            Delegate
          </TabsTrigger>
          <TabsTrigger value="voting" className="gap-2">
            <Wallet className="h-4 w-4" />
            My Votes
          </TabsTrigger>
        </TabsList>

        <TabsContent value="proposals" className="space-y-4">
          <ProposalList
            proposals={proposals}
            onVote={handleVote}
            onExecute={handleExecute}
            onSelectProposal={setSelectedProposal}
            loading={loading}
          />
        </TabsContent>

        <TabsContent value="create">
          <Card className="p-6">
            <ProposalCreationForm
              onSubmit={handleCreateProposal}
              isLoading={loading}
              votingPower={votingPower}
              threshold={governanceParams?.proposalThreshold || "0"}
            />
          </Card>
        </TabsContent>

        <TabsContent value="delegate">
          <Card className="p-6">
            <DelegationPanel
              address={currentDelegate || ""}
              currentDelegate={currentDelegate || ""}
              votingPower={votingPower}
              onDelegate={handleDelegate}
              isLoading={loading}
            />
          </Card>
        </TabsContent>

        <TabsContent value="voting">
          {selectedProposalData ? (
            <Card className="p-6">
              <VotingInterface
                proposalId={selectedProposalData.id}
                forVotes={selectedProposalData.forVotes}
                againstVotes={selectedProposalData.againstVotes}
                abstainVotes={selectedProposalData.abstainVotes || "0"}
                quorum={governanceParams?.quorumVotes || "0"}
                state={selectedProposalData.state as any}
                votingPower={votingPower}
                onVote={handleVote}
                isLoading={loading}
              />
            </Card>
          ) : (
            <Card className="p-12 text-center">
              <Vote className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No Proposal Selected</h3>
              <p className="text-muted-foreground">
                Select a proposal from the Proposals tab to vote
              </p>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
