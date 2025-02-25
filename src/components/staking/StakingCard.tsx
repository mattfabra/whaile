import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Coins, TrendingUp, Lock } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export const StakingCard = () => {
  const [amount, setAmount] = useState("");

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl md:text-2xl font-semibold">Staking & Farming</h2>
        <div className="flex gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Coins className="h-4 w-4 mr-2" />
                My Stakes
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>My Stakes</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                {[
                  { name: "ETH-USDT LP", staked: "$1,200", earned: "$45.20", apy: "12.5%" },
                  { name: "SOL Staking", staked: "$800", earned: "$12.80", apy: "6.8%" },
                ].map((stake, i) => (
                  <div key={i} className="p-4 bg-muted rounded-lg">
                    <div className="flex justify-between items-center">
                      <h3 className="font-medium">{stake.name}</h3>
                      <span className="text-success">{stake.apy} APY</span>
                    </div>
                    <div className="mt-2 flex justify-between text-sm text-muted-foreground">
                      <span>Staked: {stake.staked}</span>
                      <span>Earned: {stake.earned}</span>
                    </div>
                  </div>
                ))}
              </div>
            </DialogContent>
          </Dialog>
          
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <TrendingUp className="h-4 w-4 mr-2" />
                Rewards
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>My Rewards</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="p-4 bg-muted rounded-lg">
                  <h3 className="font-medium mb-2">Total Earnings</h3>
                  <p className="text-2xl font-bold text-success">$58.00</p>
                  <p className="text-sm text-muted-foreground mt-2">From all staking positions</p>
                </div>
                <div className="grid gap-4">
                  {[
                    { token: "ETH-USDT", amount: "0.021 ETH", value: "$45.20" },
                    { token: "SOL", amount: "0.42 SOL", value: "$12.80" },
                  ].map((reward, i) => (
                    <div key={i} className="flex justify-between items-center p-3 bg-muted rounded-lg">
                      <div>
                        <p className="font-medium">{reward.token}</p>
                        <p className="text-sm text-muted-foreground">{reward.amount}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{reward.value}</p>
                        <Button size="sm" variant="outline" className="mt-1">
                          Claim
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </DialogContent>
          </Dialog>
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
