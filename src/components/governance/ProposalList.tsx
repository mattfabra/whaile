import React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { OnchainProposal } from "@/hooks/useOnchainGovernance";
import { CheckCircle, XCircle, Clock, Play, Loader2 } from "lucide-react";

interface ProposalListProps {
  proposals: OnchainProposal[];
  onVote: (proposalId: string, support: 0 | 1 | 2) => Promise<void>;
  onExecute: (proposalId: string) => Promise<void>;
  onSelectProposal: (proposalId: string) => void;
  loading: boolean;
}

export const ProposalList: React.FC<ProposalListProps> = ({
  proposals,
  onVote,
  onExecute,
  onSelectProposal,
  loading,
}) => {
  const getStatusBadge = (state: string) => {
    const variants: Record<string, { label: string; icon: React.ReactNode; variant: any }> = {
      active: { label: "Active", icon: <Clock className="h-3 w-3" />, variant: "default" },
      succeeded: { label: "Passed", icon: <CheckCircle className="h-3 w-3" />, variant: "default" },
      defeated: { label: "Rejected", icon: <XCircle className="h-3 w-3" />, variant: "destructive" },
      queued: { label: "Queued", icon: <Clock className="h-3 w-3" />, variant: "secondary" },
      executed: { label: "Executed", icon: <CheckCircle className="h-3 w-3" />, variant: "secondary" },
      pending: { label: "Pending", icon: <Loader2 className="h-3 w-3 animate-spin" />, variant: "outline" },
    };

    const config = variants[state] || variants.pending;

    return (
      <Badge variant={config.variant} className="gap-1">
        {config.icon}
        {config.label}
      </Badge>
    );
  };

  const calculateProgress = (forVotes: string, againstVotes: string) => {
    const total = BigInt(forVotes) + BigInt(againstVotes);
    if (total === BigInt(0)) return 50;
    return Number((BigInt(forVotes) * BigInt(100)) / total);
  };

  const formatVotes = (votes: string) => {
    const num = BigInt(votes);
    return (Number(num) / 1000).toFixed(1) + "K";
  };

  if (loading && proposals.length === 0) {
    return (
      <div className="text-center py-12">
        <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
        <p className="text-muted-foreground">Loading proposals...</p>
      </div>
    );
  }

  if (proposals.length === 0) {
    return (
      <Card className="p-12 text-center">
        <p className="text-muted-foreground">No proposals found</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {proposals.map((proposal) => (
        <Card key={proposal.id} className="p-6 hover:shadow-lg transition-shadow">
          <div className="flex items-start justify-between mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-xl font-semibold">{proposal.title}</h3>
                {getStatusBadge(proposal.state)}
              </div>
              <p className="text-muted-foreground text-sm mb-2">{proposal.description}</p>
              <p className="text-xs text-muted-foreground">
                Proposed by {proposal.proposer.slice(0, 6)}...{proposal.proposer.slice(-4)}
              </p>
            </div>
          </div>

          <div className="space-y-3 mb-4">
            <div className="flex justify-between items-center text-sm">
              <div className="flex items-center gap-4">
                <span className="text-success">
                  For: {formatVotes(proposal.forVotes)}
                </span>
                <span className="text-destructive">
                  Against: {formatVotes(proposal.againstVotes)}
                </span>
                {proposal.abstainVotes && (
                  <span className="text-muted-foreground">
                    Abstain: {formatVotes(proposal.abstainVotes)}
                  </span>
                )}
              </div>
            </div>
            <Progress value={calculateProgress(proposal.forVotes, proposal.againstVotes)} />
          </div>

          <div className="flex gap-2">
            {proposal.state === "active" && (
              <>
                <Button
                  size="sm"
                  onClick={() => onVote(proposal.id, 1)}
                  disabled={loading}
                  className="flex-1"
                >
                  Vote For
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => onVote(proposal.id, 0)}
                  disabled={loading}
                  className="flex-1"
                >
                  Vote Against
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onVote(proposal.id, 2)}
                  disabled={loading}
                  className="flex-1"
                >
                  Abstain
                </Button>
              </>
            )}
            {proposal.state === "succeeded" && (
              <Button
                size="sm"
                onClick={() => onExecute(proposal.id)}
                disabled={loading}
                className="w-full"
              >
                <Play className="h-4 w-4 mr-2" />
                Execute Proposal
              </Button>
            )}
            {proposal.state === "executed" && (
              <Button size="sm" variant="outline" disabled className="w-full">
                <CheckCircle className="h-4 w-4 mr-2" />
                Executed
              </Button>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
};
