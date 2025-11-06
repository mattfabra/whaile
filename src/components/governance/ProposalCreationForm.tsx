import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { PlusCircle, Trash2, AlertCircle } from "lucide-react";
import { ProposalAction } from "@/hooks/useOnchainGovernance";

interface ProposalCreationFormProps {
  onSubmit: (data: { title: string; description: string; actions: ProposalAction[] }) => Promise<void>;
  isLoading: boolean;
  votingPower: string;
  threshold: string;
}

export const ProposalCreationForm: React.FC<ProposalCreationFormProps> = ({
  onSubmit,
  isLoading,
  votingPower,
  threshold,
}) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [actions, setActions] = useState<ProposalAction[]>([
    { target: "", value: "0", signature: "", calldata: "0x", description: "" },
  ]);

  const hasEnoughVotingPower = BigInt(votingPower) >= BigInt(threshold || "0");

  const addAction = () => {
    setActions([
      ...actions,
      { target: "", value: "0", signature: "", calldata: "0x", description: "" },
    ]);
  };

  const removeAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const updateAction = (index: number, field: keyof ProposalAction, value: string) => {
    const newActions = [...actions];
    newActions[index] = { ...newActions[index], [field]: value };
    setActions(newActions);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasEnoughVotingPower) return;
    await onSubmit({ title, description, actions });
    setTitle("");
    setDescription("");
    setActions([{ target: "", value: "0", signature: "", calldata: "0x", description: "" }]);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Create New Proposal</h2>
        <p className="text-muted-foreground">
          Submit a proposal for community voting. Ensure you have sufficient voting power.
        </p>
      </div>

      {!hasEnoughVotingPower && (
        <Card className="p-4 border-destructive bg-destructive/10">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-destructive mt-0.5" />
            <div>
              <h4 className="font-semibold text-destructive">Insufficient Voting Power</h4>
              <p className="text-sm text-muted-foreground">
                You need at least {(Number(threshold) / 1000).toFixed(1)}K voting power to create a proposal.
                Your current power: {(Number(votingPower) / 1000).toFixed(1)}K
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="space-y-2">
        <Label htmlFor="title">Proposal Title</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Reduce protocol fee to 0.25%"
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Provide detailed information about the proposal, rationale, and expected impact..."
          rows={6}
          required
        />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Label>Proposal Actions</Label>
          <Button type="button" size="sm" variant="outline" onClick={addAction}>
            <PlusCircle className="h-4 w-4 mr-2" />
            Add Action
          </Button>
        </div>

        {actions.map((action, index) => (
          <Card key={index} className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm">Action {index + 1}</h4>
              {actions.length > 1 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => removeAction(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-xs">Target Contract</Label>
                <Input
                  value={action.target}
                  onChange={(e) => updateAction(index, "target", e.target.value)}
                  placeholder="0x..."
                  className="text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs">Value (ETH)</Label>
                <Input
                  value={action.value}
                  onChange={(e) => updateAction(index, "value", e.target.value)}
                  placeholder="0"
                  className="text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Function Signature</Label>
              <Input
                value={action.signature}
                onChange={(e) => updateAction(index, "signature", e.target.value)}
                placeholder="e.g., setFee(uint256)"
                className="text-sm"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Calldata</Label>
              <Input
                value={action.calldata}
                onChange={(e) => updateAction(index, "calldata", e.target.value)}
                placeholder="0x..."
                className="text-sm"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Action Description</Label>
              <Input
                value={action.description}
                onChange={(e) => updateAction(index, "description", e.target.value)}
                placeholder="Brief description of this action"
                className="text-sm"
              />
            </div>
          </Card>
        ))}
      </div>

      <Button type="submit" className="w-full" disabled={isLoading || !hasEnoughVotingPower}>
        {isLoading ? "Creating Proposal..." : "Submit Proposal"}
      </Button>
    </form>
  );
};
