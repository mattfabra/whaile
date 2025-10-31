import React from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { CheckCircle2, XCircle, MinusCircle, Clock, CheckCheck } from 'lucide-react';
import { Proposal } from '@/hooks/useGovernance';
import { formatDistanceToNow } from 'date-fns';

interface ProposalCardProps {
  proposal: Proposal;
  onVote: (proposalId: string, support: 0 | 1 | 2) => void;
  onExecute?: (proposalId: string) => void;
  state: string;
}

export const ProposalCard: React.FC<ProposalCardProps> = ({ 
  proposal, 
  onVote, 
  onExecute,
  state 
}) => {
  const totalVotes = Number(proposal.votesFor) + Number(proposal.votesAgainst) + Number(proposal.votesAbstain);
  const forPercentage = totalVotes > 0 ? (Number(proposal.votesFor) / totalVotes) * 100 : 0;
  const againstPercentage = totalVotes > 0 ? (Number(proposal.votesAgainst) / totalVotes) * 100 : 0;
  const abstainPercentage = totalVotes > 0 ? (Number(proposal.votesAbstain) / totalVotes) * 100 : 0;
  const quorumPercentage = totalVotes > 0 ? (totalVotes / Number(proposal.quorum)) * 100 : 0;

  const isActive = state === 'Active';
  const isPassed = state === 'Passed';
  const isExecuted = state === 'Executed';

  const getStatusBadge = () => {
    switch (state) {
      case 'Active':
        return <Badge variant="default" className="bg-blue-500">Active</Badge>;
      case 'Passed':
        return <Badge variant="default" className="bg-green-500">Passed</Badge>;
      case 'Executed':
        return <Badge variant="default" className="bg-purple-500">Executed</Badge>;
      case 'Rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="secondary">{state}</Badge>;
    }
  };

  const formatVotes = (votes: string) => {
    const num = Number(votes);
    if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(2)}K`;
    return num.toFixed(0);
  };

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="space-y-1 flex-1">
            <CardTitle className="text-xl">{proposal.title}</CardTitle>
            <CardDescription>
              Proposed by {proposal.proposer.slice(0, 6)}...{proposal.proposer.slice(-4)}
            </CardDescription>
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">{proposal.description}</p>
        
        <div className="space-y-3">
          {/* For Votes */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-500" />
                <span>For</span>
              </div>
              <span className="font-medium">{formatVotes(proposal.votesFor)} ({forPercentage.toFixed(1)}%)</span>
            </div>
            <Progress value={forPercentage} className="h-2 bg-secondary" />
          </div>

          {/* Against Votes */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-500" />
                <span>Against</span>
              </div>
              <span className="font-medium">{formatVotes(proposal.votesAgainst)} ({againstPercentage.toFixed(1)}%)</span>
            </div>
            <Progress value={againstPercentage} className="h-2 bg-secondary" />
          </div>

          {/* Abstain Votes */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <MinusCircle className="h-4 w-4 text-gray-500" />
                <span>Abstain</span>
              </div>
              <span className="font-medium">{formatVotes(proposal.votesAbstain)} ({abstainPercentage.toFixed(1)}%)</span>
            </div>
            <Progress value={abstainPercentage} className="h-2 bg-secondary" />
          </div>

          {/* Quorum */}
          <div className="pt-2 border-t space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Quorum Progress</span>
              <span className="font-medium">{quorumPercentage.toFixed(1)}%</span>
            </div>
            <Progress value={Math.min(quorumPercentage, 100)} className="h-2" />
          </div>
        </div>

        {/* Time Info */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          {isActive ? (
            <span>Ends {formatDistanceToNow(proposal.endTime, { addSuffix: true })}</span>
          ) : isExecuted ? (
            <span>Executed {formatDistanceToNow(proposal.executionTime!, { addSuffix: true })}</span>
          ) : (
            <span>Ended {formatDistanceToNow(proposal.endTime, { addSuffix: true })}</span>
          )}
        </div>
      </CardContent>

      <CardFooter className="flex gap-2">
        {isActive && (
          <>
            <Button
              variant="default"
              size="sm"
              onClick={() => onVote(proposal.id, 1)}
              className="flex-1"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Vote For
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => onVote(proposal.id, 0)}
              className="flex-1"
            >
              <XCircle className="h-4 w-4 mr-2" />
              Vote Against
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onVote(proposal.id, 2)}
            >
              <MinusCircle className="h-4 w-4 mr-2" />
              Abstain
            </Button>
          </>
        )}
        {isPassed && onExecute && (
          <Button
            variant="default"
            size="sm"
            onClick={() => onExecute(proposal.id)}
            className="w-full"
          >
            <CheckCheck className="h-4 w-4 mr-2" />
            Execute Proposal
          </Button>
        )}
      </CardFooter>
    </Card>
  );
};
