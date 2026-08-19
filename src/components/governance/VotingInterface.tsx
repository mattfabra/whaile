import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ThumbsUp, ThumbsDown, MinusCircle, Loader2 } from 'lucide-react';
import { VoteType, ProposalState } from '@/services/contracts/governanceContractService';
import { Progress } from '@/components/ui/progress';

interface VotingInterfaceProps {
  proposalId: string;
  state: ProposalState;
  forVotes: string;
  againstVotes: string;
  abstainVotes: string;
  quorum: string;
  votingPower: string;
  onVote: (proposalId: string, support: VoteType, reason?: string) => Promise<void>;
  isLoading: boolean;
}

export const VotingInterface = ({
  proposalId,
  state,
  forVotes,
  againstVotes,
  abstainVotes,
  quorum,
  votingPower,
  onVote,
  isLoading
}: VotingInterfaceProps) => {
  const [reason, setReason] = useState('');
  const [selectedVote, setSelectedVote] = useState<VoteType | null>(null);

  const totalVotes = parseFloat(forVotes) + parseFloat(againstVotes) + parseFloat(abstainVotes);
  const forPercentage = totalVotes > 0 ? (parseFloat(forVotes) / totalVotes) * 100 : 0;
  const againstPercentage = totalVotes > 0 ? (parseFloat(againstVotes) / totalVotes) * 100 : 0;
  const abstainPercentage = totalVotes > 0 ? (parseFloat(abstainVotes) / totalVotes) * 100 : 0;
  const quorumPercentage = parseFloat(quorum) > 0 ? (totalVotes / parseFloat(quorum)) * 100 : 0;

  const canVote = state === ProposalState.Active && parseFloat(votingPower) > 0;
  const hasQuorum = totalVotes >= parseFloat(quorum);

  const handleVote = async (support: VoteType) => {
    setSelectedVote(support);
    try {
      await onVote(proposalId, support, reason.trim() || undefined);
      setReason('');
      setSelectedVote(null);
    } catch (error) {
      setSelectedVote(null);
    }
  };

  return (
    <Card className="p-6 space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-4">Votação</h3>

        {/* Voting Power Display */}
        <div className="mb-4 p-3 bg-muted rounded-lg">
          <div className="text-sm text-muted-foreground">Seu Voting Power</div>
          <div className="text-2xl font-bold text-foreground">
            {parseFloat(votingPower).toFixed(2)} WHAI
          </div>
        </div>

        {/* Vote Distribution */}
        <div className="space-y-3 mb-6">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="flex items-center">
                <ThumbsUp className="h-4 w-4 mr-1 text-success" />
                A Favor
              </span>
              <span className="font-semibold">
                {parseFloat(forVotes).toFixed(2)} ({forPercentage.toFixed(1)}%)
              </span>
            </div>
            <Progress value={forPercentage} className="h-2 [&>div]:bg-success" />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="flex items-center">
                <ThumbsDown className="h-4 w-4 mr-1 text-destructive" />
                Contra
              </span>
              <span className="font-semibold">
                {parseFloat(againstVotes).toFixed(2)} ({againstPercentage.toFixed(1)}%)
              </span>
            </div>
            <Progress value={againstPercentage} className="h-2 [&>div]:bg-destructive" />
          </div>

          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="flex items-center">
                <MinusCircle className="h-4 w-4 mr-1 text-gray-600" />
                Abstenção
              </span>
              <span className="font-semibold">
                {parseFloat(abstainVotes).toFixed(2)} ({abstainPercentage.toFixed(1)}%)
              </span>
            </div>
            <Progress value={abstainPercentage} className="h-2 [&>div]:bg-gray-600" />
          </div>
        </div>

        {/* Quorum Status */}
        <div className="mb-6 p-3 bg-muted rounded-lg">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-muted-foreground">Quorum</span>
            <Badge variant={hasQuorum ? 'default' : 'secondary'}>
              {hasQuorum ? 'Atingido' : 'Não Atingido'}
            </Badge>
          </div>
          <Progress value={Math.min(quorumPercentage, 100)} className="h-2" />
          <div className="text-xs text-muted-foreground mt-1">
            {totalVotes.toFixed(2)} / {parseFloat(quorum).toFixed(2)} WHAI ({quorumPercentage.toFixed(1)}%)
          </div>
        </div>

        {/* Voting Buttons */}
        {canVote ? (
          <>
            <div className="mb-4">
              <Label htmlFor="reason">Razão do Voto (Opcional)</Label>
              <Textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Explique sua decisão..."
                rows={3}
                disabled={isLoading}
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                onClick={() => handleVote(VoteType.For)}
                disabled={isLoading}
                className="border-success text-success hover:bg-success hover:text-white"
              >
                {isLoading && selectedVote === VoteType.For ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <ThumbsUp className="h-4 w-4 mr-2" />
                    A Favor
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                onClick={() => handleVote(VoteType.Against)}
                disabled={isLoading}
                className="border-destructive text-destructive hover:bg-destructive hover:text-white"
              >
                {isLoading && selectedVote === VoteType.Against ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <ThumbsDown className="h-4 w-4 mr-2" />
                    Contra
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                onClick={() => handleVote(VoteType.Abstain)}
                disabled={isLoading}
                className="border-gray-600 text-gray-600 hover:bg-gray-600 hover:text-white"
              >
                {isLoading && selectedVote === VoteType.Abstain ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <MinusCircle className="h-4 w-4 mr-2" />
                    Abstenção
                  </>
                )}
              </Button>
            </div>
          </>
        ) : (
          <div className="text-center p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              {parseFloat(votingPower) === 0
                ? 'Você precisa delegar seus votos para participar'
                : 'Esta proposta não está mais ativa para votação'}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
};
