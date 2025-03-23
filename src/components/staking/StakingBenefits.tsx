
import React from "react";
import { Card } from "@/components/ui/card";
import { TrendingUp, Lock, Coins } from "lucide-react";

export const StakingBenefits: React.FC = () => {
  return (
    <Card className="p-4 bg-muted/50">
      <h3 className="font-medium mb-2">Staking Benefits</h3>
      <div className="space-y-3">
        <div className="flex items-start">
          <TrendingUp className="h-5 w-5 mr-2 text-success mt-0.5" />
          <div>
            <p className="font-medium">Earn Passive Income</p>
            <p className="text-sm text-muted-foreground">Receive rewards for holding your assets</p>
          </div>
        </div>
        <div className="flex items-start">
          <Lock className="h-5 w-5 mr-2 text-primary mt-0.5" />
          <div>
            <p className="font-medium">Network Security</p>
            <p className="text-sm text-muted-foreground">Support blockchain validation and governance</p>
          </div>
        </div>
        <div className="flex items-start">
          <Coins className="h-5 w-5 mr-2 text-amber-500 mt-0.5" />
          <div>
            <p className="font-medium">Compound Returns</p>
            <p className="text-sm text-muted-foreground">Stake rewards to increase your holdings</p>
          </div>
        </div>
      </div>
    </Card>
  );
};
