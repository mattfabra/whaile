import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Users, Info, CheckCircle } from "lucide-react";

interface DelegationPanelProps {
  address: string;
  currentDelegate: string;
  votingPower: string;
  onDelegate: (delegatee: string) => Promise<void>;
  isLoading: boolean;
}

export const DelegationPanel: React.FC<DelegationPanelProps> = ({
  address,
  currentDelegate,
  votingPower,
  onDelegate,
  isLoading,
}) => {
  const [delegatee, setDelegatee] = useState("");

  const handleDelegate = async (e: React.FormEvent) => {
    e.preventDefault();
    await onDelegate(delegatee);
    setDelegatee("");
  };

  const handleSelfDelegate = () => {
    setDelegatee(address);
  };

  const isDelegatingToSelf = currentDelegate.toLowerCase() === address.toLowerCase();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Delegate Voting Power</h2>
        <p className="text-muted-foreground">
          Delegate your voting power to another address or vote directly yourself
        </p>
      </div>

      <Card className="p-4 bg-muted/50">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-primary mt-0.5" />
          <div className="space-y-2 text-sm">
            <p>
              <strong>Current Voting Power:</strong> {(Number(votingPower) / 1000).toFixed(1)}K WHAI
            </p>
            <p>
              <strong>Current Delegate:</strong>{" "}
              {currentDelegate ? (
                <>
                  {currentDelegate.slice(0, 6)}...{currentDelegate.slice(-4)}
                  {isDelegatingToSelf && (
                    <CheckCircle className="inline-block ml-2 h-4 w-4 text-green-500" />
                  )}
                </>
              ) : (
                "Not delegated"
              )}
            </p>
          </div>
        </div>
      </Card>

      <form onSubmit={handleDelegate} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="delegatee">Delegate Address</Label>
          <Input
            id="delegatee"
            value={delegatee}
            onChange={(e) => setDelegatee(e.target.value)}
            placeholder="0x..."
            required
          />
        </div>

        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleSelfDelegate}
            className="flex-1"
          >
            <Users className="h-4 w-4 mr-2" />
            Delegate to Self
          </Button>
          <Button type="submit" disabled={isLoading || !delegatee} className="flex-1">
            {isLoading ? "Delegating..." : "Delegate"}
          </Button>
        </div>
      </form>

      <Card className="p-4 border-amber-500/50 bg-amber-500/10">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-amber-500 mt-0.5" />
          <div className="text-sm">
            <h4 className="font-semibold mb-1">About Delegation</h4>
            <ul className="space-y-1 text-muted-foreground">
              <li>• Delegation does not transfer your tokens</li>
              <li>• You can change your delegate at any time</li>
              <li>• Delegating to yourself allows you to vote directly</li>
              <li>• Delegated voting power is used for all active proposals</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
};
