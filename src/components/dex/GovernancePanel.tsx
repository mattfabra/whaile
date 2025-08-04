import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Vote, Plus, CheckCircle, XCircle, Clock, Play } from "lucide-react";
import { GovernanceProposal } from "@/types/contracts";
import { governanceService } from "@/services/contracts/governanceService";
import { formatCurrency } from "@/utils/cryptoFormatters";
import { CreateProposalDialog } from "./dialogs/CreateProposalDialog";
import { VoteDialog } from "./dialogs/VoteDialog";
import { toast } from "sonner";

export const GovernancePanel: React.FC = () => {
  const [proposals, setProposals] = useState<GovernanceProposal[]>([]);
  const [votingPower, setVotingPower] = useState<string>("0");
  const [loading, setLoading] = useState(true);
  const [createProposalOpen, setCreateProposalOpen] = useState(false);
  const [voteDialogOpen, setVoteDialogOpen] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState<GovernanceProposal | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [proposalsData, votingPowerData] = await Promise.all([
        governanceService.getAllProposals(),
        governanceService.getUserVotingPower("0x1234567890123456789012345678901234567890")
      ]);
      setProposals(proposalsData);
      setVotingPower(votingPowerData);
    } catch (error) {
      console.error("Failed to load governance data:", error);
      toast.error("Failed to load governance data");
    } finally {
      setLoading(false);
    }
  };

  const handleVote = (proposal: GovernanceProposal) => {
    setSelectedProposal(proposal);
    setVoteDialogOpen(true);
  };

  const handleExecute = async (proposalId: string) => {
    try {
      const result = await governanceService.executeProposal(proposalId);
      if (result.success) {
        toast.success("Proposal executed successfully!");
        loadData();
      } else {
        toast.error(result.error || "Failed to execute proposal");
      }
    } catch (error) {
      console.error("Execute proposal error:", error);
      toast.error("Failed to execute proposal");
    }
  };

  const onProposalCreated = () => {
    setCreateProposalOpen(false);
    loadData();
    toast.success("Proposal created successfully!");
  };

  const onVoteCast = () => {
    setVoteDialogOpen(false);
    loadData();
    toast.success("Vote cast successfully!");
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <Clock className="h-4 w-4" />;
      case "succeeded":
        return <CheckCircle className="h-4 w-4" />;
      case "defeated":
        return <XCircle className="h-4 w-4" />;
      case "executed":
        return <Play className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "succeeded":
        return "bg-green-500/10 text-green-600 border-green-500/20";
      case "defeated":
        return "bg-red-500/10 text-red-600 border-red-500/20";
      case "executed":
        return "bg-purple-500/10 text-purple-600 border-purple-500/20";
      default:
        return "bg-gray-500/10 text-gray-600 border-gray-500/20";
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-6 bg-muted rounded mb-4"></div>
              <div className="space-y-2">
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold">Governance</h2>
          <p className="text-muted-foreground">
            Participate in protocol governance and shape the future of the DEX
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Your Voting Power</p>
            <p className="text-lg font-bold">{formatCurrency(parseFloat(votingPower), 0)}</p>
          </div>
          <Button onClick={() => setCreateProposalOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Create Proposal
          </Button>
        </div>
      </div>

      {/* Proposals */}
      <Tabs defaultValue="active" className="w-full">
        <TabsList className="grid w-full grid-cols-2 gap-1 md:grid-cols-4">
          <TabsTrigger value="active" className="text-xs md:text-sm">
            <span className="truncate">Active</span>
          </TabsTrigger>
          <TabsTrigger value="succeeded" className="text-xs md:text-sm">
            <span className="truncate">Succeeded</span>
          </TabsTrigger>
          <TabsTrigger value="defeated" className="text-xs md:text-sm">
            <span className="truncate">Defeated</span>
          </TabsTrigger>
          <TabsTrigger value="executed" className="text-xs md:text-sm">
            <span className="truncate">Executed</span>
          </TabsTrigger>
        </TabsList>

        {["active", "succeeded", "defeated", "executed"].map((status) => (
          <TabsContent key={status} value={status} className="space-y-4">
            {proposals
              .filter(proposal => proposal.status === status)
              .map((proposal) => (
                <Card key={proposal.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <h3 className="text-lg font-semibold">{proposal.title}</h3>
                          <Badge 
                            variant="outline" 
                            className={getStatusColor(proposal.status)}
                          >
                            {getStatusIcon(proposal.status)}
                            <span className="ml-1 capitalize">{proposal.status}</span>
                          </Badge>
                        </div>
                        <p className="text-muted-foreground text-sm mb-3">
                          {proposal.description}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Proposed by: {proposal.proposer.slice(0, 8)}...{proposal.proposer.slice(-6)}
                        </p>
                      </div>
                      
                      <div className="flex space-x-2 ml-4">
                        {proposal.status === "active" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleVote(proposal)}
                            disabled={parseFloat(votingPower) === 0}
                          >
                            <Vote className="h-4 w-4 mr-1" />
                            Vote
                          </Button>
                        )}
                        {proposal.status === "succeeded" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleExecute(proposal.id)}
                          >
                            <Play className="h-4 w-4 mr-1" />
                            Execute
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* Voting Results */}
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">For Votes</span>
                        <span className="font-medium text-green-600">
                          {formatCurrency(parseFloat(proposal.for_votes), 0)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Against Votes</span>
                        <span className="font-medium text-red-600">
                          {formatCurrency(parseFloat(proposal.against_votes), 0)}
                        </span>
                      </div>
                      
                      {/* Vote Progress Bar */}
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-500 h-2 rounded-full transition-all"
                          style={{
                            width: `${
                              (parseFloat(proposal.for_votes) / 
                               (parseFloat(proposal.for_votes) + parseFloat(proposal.against_votes))) * 100
                            }%`
                          }}
                        />
                      </div>
                      
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Block {proposal.start_block}</span>
                        <span>Ends at block {proposal.end_block}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            
            {proposals.filter(p => p.status === status).length === 0 && (
              <Card>
                <CardContent className="p-8 text-center">
                  <Vote className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No {status} proposals</h3>
                  <p className="text-muted-foreground">
                    There are no {status} proposals at the moment.
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Dialogs */}
      <CreateProposalDialog
        open={createProposalOpen}
        onClose={() => setCreateProposalOpen(false)}
        onSuccess={onProposalCreated}
      />
      
      {selectedProposal && (
        <VoteDialog
          open={voteDialogOpen}
          onClose={() => setVoteDialogOpen(false)}
          proposal={selectedProposal}
          votingPower={votingPower}
          onSuccess={onVoteCast}
        />
      )}
    </div>
  );
};