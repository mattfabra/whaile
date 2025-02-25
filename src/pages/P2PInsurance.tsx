import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Users, Check, ArrowLeft, Shield, Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const P2PInsurance = () => {
  const navigate = useNavigate();
  const [contribution, setContribution] = useState("");
  const [asset, setAsset] = useState("");

  const poolStats = {
    totalValue: "5,234,567",
    activeContributors: "1,245",
    claimsPaid: "324",
    averageAPY: "8.5"
  };

  return (
    <div className="container mx-auto p-4">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>

      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <Users className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">P2P Insurance Pool</h1>
          </div>

          <p className="text-muted-foreground mb-6">
            Join our decentralized insurance pool where participants collectively protect each other.
            Earn rewards for providing liquidity while helping secure the DeFi ecosystem.
          </p>

          <div className="grid gap-6 md:grid-cols-2 mb-8">
            <Card className="p-4">
              <h3 className="font-semibold mb-4">Coverage Types</h3>
              <ul className="space-y-3">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Exchange insolvencies</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Lost private keys (if registered)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Trading-related risks</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Smart contract vulnerabilities</span>
                </li>
              </ul>
            </Card>

            <Card className="p-4">
              <h3 className="font-semibold mb-4">Pool Statistics</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Total Pool Value</p>
                  <p className="text-lg font-bold">${poolStats.totalValue}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Active Contributors</p>
                  <p className="text-lg font-bold">{poolStats.activeContributors}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Claims Paid</p>
                  <p className="text-lg font-bold">{poolStats.claimsPaid}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">Average APY</p>
                  <p className="text-lg font-bold text-success">{poolStats.averageAPY}%</p>
                </div>
              </div>
            </Card>
          </div>

          <Card className="p-6 mb-8">
            <h3 className="font-semibold mb-4">Contribute to Pool</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Select Asset</label>
                <Select onValueChange={setAsset}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose asset to stake" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USDC">USDC</SelectItem>
                    <SelectItem value="ETH">ETH</SelectItem>
                    <SelectItem value="BTC">BTC</SelectItem>
                    <SelectItem value="SOL">SOL</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Contribution Amount</label>
                <Input 
                  type="number" 
                  placeholder="Enter amount"
                  value={contribution}
                  onChange={(e) => setContribution(e.target.value)}
                />
              </div>

              <div className="bg-muted p-4 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Estimated APY</span>
                  <span className="font-medium text-success">8.5%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Pool Share</span>
                  <span className="font-medium">0.05%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Service Fee</span>
                  <span className="font-medium">1%</span>
                </div>
              </div>

              <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" size="lg">
                Join Insurance Pool
              </Button>
            </div>
          </Card>

          <div className="bg-muted p-4 rounded-lg">
            <h3 className="font-semibold mb-2">How It Works</h3>
            <ol className="space-y-2 list-decimal list-inside text-muted-foreground">
              <li>Stake your crypto in the decentralized insurance pool</li>
              <li>Earn yield while providing coverage for others</li>
              <li>Claims are automatically processed via smart contracts</li>
              <li>Receive rewards proportional to your contribution</li>
            </ol>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default P2PInsurance;
