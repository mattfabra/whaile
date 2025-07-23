import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GovernanceProposal } from "@/types/contracts";
import { governanceService } from "@/services/contracts/governanceService";
import { formatCurrency } from "@/utils/cryptoFormatters";
import { toast } from "sonner";

interface VoteDialogProps {
  open: boolean;
  onClose: () => void;
  proposal: GovernanceProposal;
  votingPower: string;
  onSuccess: () => void;
}

export const VoteDialog: React.FC<VoteDialogProps> = ({
  open,
  onClose,
  proposal,
  votingPower,
  onSuccess
}) => {
  const [voteAmount, setVoteAmount] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleVote = async (support: boolean) => {
    if (!voteAmount || parseFloat(voteAmount) <= 0) {
      toast.error("Please enter a valid voting amount");
      return;
    }

    setIsLoading(true);
    try {
      const result = await governanceService.vote(proposal.id, support, voteAmount);
      
      if (result.success) {
        onSuccess();
        setVoteAmount("");
      } else {
        toast.error(result.error || "Failed to cast vote");
      }
    } catch (error) {
      console.error("Vote error:", error);
      toast.error("Failed to cast vote");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Vote on Proposal</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-accent/30 p-4 rounded-lg">
            <h4 className="font-medium mb-2">{proposal.title}</h4>
            <p className="text-sm text-muted-foreground">
              {proposal.description.substring(0, 150)}...
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="voteAmount">Voting Power to Use</Label>
            <Input
              id="voteAmount"
              type="number"
              placeholder="0"
              value={voteAmount}
              onChange={(e) => setVoteAmount(e.target.value)}
              max={votingPower}
            />
            <p className="text-xs text-muted-foreground">
              Available: {formatCurrency(parseFloat(votingPower), 0)} votes
            </p>
          </div>

          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={() => handleVote(false)}
              disabled={isLoading || !voteAmount}
              className="flex-1 text-red-600 border-red-200 hover:bg-red-50"
            >
              {isLoading ? "Voting..." : "Vote Against"}
            </Button>
            <Button
              onClick={() => handleVote(true)}
              disabled={isLoading || !voteAmount}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              {isLoading ? "Voting..." : "Vote For"}
            </Button>
          </div>

          <Button
            variant="ghost"
            onClick={onClose}
            disabled={isLoading}
            className="w-full"
          >
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};