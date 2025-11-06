import React from "react";
import { Card } from "@/components/ui/card";
import { Vote, Users, Clock, Target } from "lucide-react";
import { OnchainProposal, GovernanceParams } from "@/hooks/useOnchainGovernance";

interface GovernanceStatsProps {
  proposals: OnchainProposal[];
  votingPower: string;
  governanceParams: GovernanceParams | null;
}

export const GovernanceStats: React.FC<GovernanceStatsProps> = ({
  proposals,
  votingPower,
  governanceParams,
}) => {
  const activeProposals = proposals.filter((p) => p.state === "active").length;
  const totalVotes = proposals.reduce(
    (sum, p) => sum + BigInt(p.forVotes) + BigInt(p.againstVotes),
    BigInt(0)
  );

  const formatNumber = (value: string | number) => {
    const num = typeof value === "string" ? BigInt(value) : BigInt(value);
    return (Number(num) / 1000).toFixed(1) + "K";
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="p-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-primary/10 rounded-lg">
            <Vote className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Active Proposals</p>
            <p className="text-2xl font-bold">{activeProposals}</p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-secondary/10 rounded-lg">
            <Users className="h-6 w-6 text-secondary" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Your Voting Power</p>
            <p className="text-2xl font-bold">{formatNumber(votingPower)}</p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-accent/10 rounded-lg">
            <Target className="h-6 w-6 text-accent" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Total Votes Cast</p>
            <p className="text-2xl font-bold">{formatNumber(totalVotes.toString())}</p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-orange-500/10 rounded-lg">
            <Clock className="h-6 w-6 text-orange-500" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Voting Period</p>
            <p className="text-2xl font-bold">
              {governanceParams ? Math.floor(governanceParams.votingPeriod / 6500) : 7} days
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};
