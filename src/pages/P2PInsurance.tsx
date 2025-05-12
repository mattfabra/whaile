
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Users, Check, ArrowLeft, Shield, Wallet, BarChart, TrendingUp, Award, Eye } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { PoolStatusTable } from "@/components/insurance/components/PoolStatusTable";

// Mock pool data
const poolsData = [
  {
    asset: "USDC",
    totalValue: 1000000,
    activeUsers: 43,
    currentApy: 8.5,
    utilization: 73,
    availableLiquidity: 270000
  },
  {
    asset: "DAI",
    totalValue: 500000,
    activeUsers: 22,
    currentApy: 7.2,
    utilization: 60,
    availableLiquidity: 200000
  },
  {
    asset: "ETH",
    totalValue: 2500000,
    activeUsers: 78,
    currentApy: 9.1,
    utilization: 82,
    availableLiquidity: 450000
  },
  {
    asset: "BTC",
    totalValue: 3200000,
    activeUsers: 64,
    currentApy: 6.8,
    utilization: 65,
    availableLiquidity: 1120000
  },
  {
    asset: "SOL",
    totalValue: 800000,
    activeUsers: 37,
    currentApy: 10.2,
    utilization: 88,
    availableLiquidity: 96000
  }
];

const P2PInsurance = () => {
  const navigate = useNavigate();
  const [contribution, setContribution] = useState("");
  const [asset, setAsset] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showPoolStatus, setShowPoolStatus] = useState(false);
  const { toast } = useToast();

  const poolStats = {
    totalValue: "5,234,567",
    activeContributors: "1,245",
    claimsPaid: "324",
    averageAPY: "8.5"
  };

  const monthlyPerformance = [
    { month: "Jan", value: 7.2 },
    { month: "Feb", value: 8.1 },
    { month: "Mar", value: 7.9 },
    { month: "Apr", value: 8.5 },
    { month: "May", value: 9.2 },
    { month: "Jun", value: 8.7 }
  ];

  const calculatePoolShare = (amount: string) => {
    if (!amount || isNaN(Number(amount))) return "0.00";
    const numAmount = Number(amount);
    
    const totalPoolValue = Number(poolStats.totalValue.replace(/,/g, ""));
    const poolShare = (numAmount / (totalPoolValue + numAmount)) * 100;
    
    return poolShare.toFixed(4);
  };

  const calculateEstimatedYield = (amount: string) => {
    if (!amount || isNaN(Number(amount))) return "0.00";
    const numAmount = Number(amount);
    
    const apy = Number(poolStats.averageAPY);
    const yearlyYield = (numAmount * apy) / 100;
    
    return yearlyYield.toFixed(2);
  };

  const handleJoinPool = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!asset || !contribution || Number(contribution) <= 0) {
      toast({
        title: "Error",
        description: "Please select an asset and enter a valid contribution amount",
        variant: "destructive",
      });
      return;
    }
    
    setShowConfirmation(true);
  };

  const confirmJoinPool = () => {
    toast({
      title: "Success",
      description: `You have successfully joined the P2P Insurance Pool with ${contribution} ${asset}`,
    });
    setShowConfirmation(false);
    setContribution("");
    setAsset("");
  };

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(-1);
  };

  const handleShowStats = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowStats(true);
  };

  const handleViewPoolStatus = () => {
    setShowPoolStatus(true);
  };

  // Find current APY for selected asset
  const getCurrentApy = () => {
    if (!asset) return "8.5";
    const selectedPool = poolsData.find(pool => pool.asset === asset);
    return selectedPool ? selectedPool.currentApy.toFixed(1) : "8.5";
  };

  return (
    <div className="container mx-auto p-4">
      <Button variant="ghost" onClick={handleBack} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>

      <main className="space-y-6">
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
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <Button 
                    variant="outline" 
                    className="w-full" 
                    onClick={handleShowStats}
                  >
                    <BarChart className="h-4 w-4 mr-2" />
                    View Performance
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={handleViewPoolStatus}
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Ver estado dos Pools
                  </Button>
                </div>
              </Card>
            </div>

            <Card className="p-6 mb-8">
              <h3 className="font-semibold mb-4">Contribute to Pool</h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Asset</label>
                  <Select onValueChange={setAsset} value={asset}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose asset to stake" />
                    </SelectTrigger>
                    <SelectContent>
                      {poolsData.map(pool => (
                        <SelectItem key={pool.asset} value={pool.asset}>{pool.asset}</SelectItem>
                      ))}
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
                    <span className="font-medium text-success">{getCurrentApy()}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Pool Share</span>
                    <span className="font-medium">{calculatePoolShare(contribution)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Estimated Yearly Yield</span>
                    <span className="font-medium">${calculateEstimatedYield(contribution)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Service Fee</span>
                    <span className="font-medium">1%</span>
                  </div>
                </div>

                <Button 
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" 
                  size="lg"
                  onClick={handleJoinPool}
                >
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
      </main>

      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Pool Contribution</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="bg-muted p-5 rounded-lg">
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Asset:</span>
                  <span className="font-medium">{asset}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Amount:</span>
                  <span className="font-medium">{contribution}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Pool Share:</span>
                  <span className="font-medium">{calculatePoolShare(contribution)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Estimated APY:</span>
                  <span className="font-medium text-success">{getCurrentApy()}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Service Fee (1%):</span>
                  <span className="font-medium">{(Number(contribution) * 0.01).toFixed(2)}</span>
                </div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              By joining this pool, you agree to contribute your assets to the collective insurance fund. 
              You will earn rewards based on your contribution, and your assets will help secure the DeFi ecosystem against risks.
            </p>
          </div>
          <DialogFooter className="flex justify-center gap-4 pt-2">
            <Button variant="outline" onClick={() => setShowConfirmation(false)}>
              Cancel
            </Button>
            <Button onClick={confirmJoinPool}>
              Confirm Contribution
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showStats} onOpenChange={setShowStats}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Pool Performance Analytics</DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="returns">Returns</TabsTrigger>
              <TabsTrigger value="risk">Risk Analysis</TabsTrigger>
            </TabsList>
            
            <TabsContent value="overview" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 flex flex-col items-center">
                  <TrendingUp className="h-10 w-10 text-success mb-2" />
                  <span className="text-lg font-bold">{poolStats.averageAPY}%</span>
                  <span className="text-xs text-muted-foreground">Average APY</span>
                </Card>
                <Card className="p-4 flex flex-col items-center">
                  <Award className="h-10 w-10 text-amber-500 mb-2" />
                  <span className="text-lg font-bold">98.7%</span>
                  <span className="text-xs text-muted-foreground">Solvency Rate</span>
                </Card>
              </div>
              
              <Card className="p-4">
                <h3 className="text-sm font-medium mb-3">Monthly APY Performance</h3>
                <div className="h-40 flex items-end justify-between gap-1">
                  {monthlyPerformance.map((month, i) => (
                    <div key={i} className="flex flex-col items-center gap-1">
                      <div 
                        className="w-8 bg-primary/80 rounded-t-sm" 
                        style={{ height: `${month.value * 4}px` }}
                      ></div>
                      <span className="text-xs text-muted-foreground">{month.month}</span>
                    </div>
                  ))}
                </div>
              </Card>
              
              <div className="flex justify-between p-4 bg-muted rounded-lg">
                <div className="flex flex-col">
                  <span className="text-sm text-muted-foreground">Growth (6m)</span>
                  <span className="font-bold text-success">+12.4%</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm text-muted-foreground">Liquidity</span>
                  <span className="font-bold">Very High</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-sm text-muted-foreground">Participants</span>
                  <span className="font-bold">Growing</span>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="returns" className="space-y-4">
              <Card className="p-4">
                <h3 className="text-sm font-medium mb-3">Return Metrics</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Average Daily Return</span>
                    <span>0.023%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Average Weekly Return</span>
                    <span>0.16%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Average Monthly Return</span>
                    <span>0.71%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Annualized Volatility</span>
                    <span>1.2%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Sharpe Ratio</span>
                    <span>3.2</span>
                  </div>
                </div>
              </Card>
              
              <Card className="p-4">
                <h3 className="text-sm font-medium mb-3">Return Distribution</h3>
                <div className="h-32 bg-muted/50 rounded-md flex items-center justify-center text-sm text-muted-foreground">
                  Return Distribution Chart
                </div>
              </Card>
            </TabsContent>
            
            <TabsContent value="risk" className="space-y-4">
              <Card className="p-4">
                <h3 className="text-sm font-medium mb-3">Risk Metrics</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Claims Ratio</span>
                    <span>12.4%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Maximum Drawdown</span>
                    <span>2.3%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Risk Score</span>
                    <span className="text-green-500 font-medium">Low (2/10)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Coverage Ratio</span>
                    <span>325%</span>
                  </div>
                </div>
              </Card>
              
              <Card className="p-4">
                <h3 className="text-sm font-medium mb-3">Claims History</h3>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Type</span>
                    <span>Amount</span>
                    <span>Status</span>
                  </div>
                  {[
                    { type: "Smart Contract", amount: "$12,500", status: "Approved" },
                    { type: "Exchange", amount: "$8,200", status: "Approved" },
                    { type: "Private Key", amount: "$5,000", status: "Rejected" },
                    { type: "Smart Contract", amount: "$9,300", status: "Approved" },
                  ].map((claim, i) => (
                    <div key={i} className="flex justify-between py-1 border-b text-sm">
                      <span>{claim.type}</span>
                      <span>{claim.amount}</span>
                      <span className={claim.status === "Approved" ? "text-green-500" : "text-red-500"}>
                        {claim.status}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <Dialog open={showPoolStatus} onOpenChange={setShowPoolStatus}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>Estado dos Pools de Seguro</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <PoolStatusTable pools={poolsData} />
          </div>
          <DialogFooter>
            <Button onClick={() => setShowPoolStatus(false)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default P2PInsurance;
