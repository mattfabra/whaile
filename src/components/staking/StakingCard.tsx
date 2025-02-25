
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Coins, TrendingUp, Lock } from "lucide-react";

export const StakingCard = () => {
  const [amount, setAmount] = useState("");

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl md:text-2xl font-semibold">Staking & Farming</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <Coins className="h-4 w-4 mr-2" />
            My Stakes
          </Button>
          <Button variant="outline" size="sm">
            <TrendingUp className="h-4 w-4 mr-2" />
            Rewards
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-4 bg-muted/50">
          <h3 className="font-medium mb-2">Available Pools</h3>
          <div className="space-y-4">
            {[
              { name: "ETH-USDT LP", apy: "12.5%", tvl: "$2.5M" },
              { name: "BTC-ETH LP", apy: "8.2%", tvl: "$4.1M" },
              { name: "SOL Staking", apy: "6.8%", tvl: "$1.2M" },
            ].map((pool, i) => (
              <div key={i} className="flex items-center justify-between p-2 bg-background rounded-lg">
                <div>
                  <p className="font-medium">{pool.name}</p>
                  <p className="text-sm text-muted-foreground">TVL: {pool.tvl}</p>
                </div>
                <div className="text-right">
                  <p className="text-success font-medium">{pool.apy} APY</p>
                  <Button size="sm" variant="outline" className="mt-1">
                    Stake
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4 bg-muted/50">
          <h3 className="font-medium mb-2">Your Positions</h3>
          <div className="space-y-4">
            {[
              { name: "ETH-USDT LP", staked: "$1,200", earned: "$45.20" },
              { name: "SOL Staking", staked: "$800", earned: "$12.80" },
            ].map((position, i) => (
              <div key={i} className="flex items-center justify-between p-2 bg-background rounded-lg">
                <div>
                  <p className="font-medium">{position.name}</p>
                  <p className="text-sm text-muted-foreground">Staked: {position.staked}</p>
                </div>
                <div className="text-right">
                  <p className="text-success font-medium">Earned: {position.earned}</p>
                  <Button size="sm" variant="outline" className="mt-1">
                    Claim
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </Card>
  );
};
