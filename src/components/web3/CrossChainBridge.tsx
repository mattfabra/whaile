import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeftRight,
  ArrowDown,
  Wallet,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ExternalLink
} from "lucide-react";

interface Network {
  id: string;
  name: string;
  chainId: number;
  symbol: string;
  icon: string;
  color: string;
}

interface BridgeTransaction {
  id: string;
  fromNetwork: string;
  toNetwork: string;
  amount: string;
  token: string;
  status: "pending" | "completed" | "failed";
  timestamp: string;
  txHash?: string;
}

const networks: Network[] = [
  {
    id: "ethereum",
    name: "Ethereum",
    chainId: 1,
    symbol: "ETH",
    icon: "⟠",
    color: "text-blue-600"
  },
  {
    id: "polygon",
    name: "Polygon",
    chainId: 137,
    symbol: "MATIC",
    icon: "⬟",
    color: "text-purple-600"
  },
  {
    id: "arbitrum",
    name: "Arbitrum",
    chainId: 42161,
    symbol: "ETH",
    icon: "🔵",
    color: "text-blue-500"
  },
  {
    id: "optimism",
    name: "Optimism",
    chainId: 10,
    symbol: "ETH",
    icon: "🔴",
    color: "text-red-500"
  },
  {
    id: "bsc",
    name: "BNB Chain",
    chainId: 56,
    symbol: "BNB",
    icon: "🟡",
    color: "text-yellow-600"
  }
];

export const CrossChainBridge: React.FC = () => {
  const { isConnected } = useWalletConnection();
  const { toast } = useToast();
  const [fromNetwork, setFromNetwork] = useState<string>("");
  const [toNetwork, setToNetwork] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [token, setToken] = useState<string>("ETH");
  const [isLoading, setIsLoading] = useState(false);
  const [transactions, setTransactions] = useState<BridgeTransaction[]>([
    {
      id: "1",
      fromNetwork: "ethereum",
      toNetwork: "polygon",
      amount: "0.5",
      token: "ETH",
      status: "completed",
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      txHash: "0x1234...5678"
    },
    {
      id: "2",
      fromNetwork: "polygon",
      toNetwork: "arbitrum",
      amount: "100",
      token: "USDC",
      status: "pending",
      timestamp: new Date(Date.now() - 1800000).toISOString()
    }
  ]);

  const getNetworkById = (id: string) => networks.find(n => n.id === id);

  const handleSwapNetworks = () => {
    const temp = fromNetwork;
    setFromNetwork(toNetwork);
    setToNetwork(temp);
  };

  const handleBridge = async () => {
    if (!isConnected) {
      toast({
        variant: "destructive",
        title: "Wallet not connected",
        description: "Please connect your wallet to bridge tokens"
      });
      return;
    }

    if (!fromNetwork || !toNetwork || !amount) {
      toast({
        variant: "destructive",
        title: "Invalid input",
        description: "Please fill in all required fields"
      });
      return;
    }

    setIsLoading(true);
    try {
      // Simulate bridge transaction
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const newTransaction: BridgeTransaction = {
        id: Date.now().toString(),
        fromNetwork,
        toNetwork,
        amount,
        token,
        status: "pending",
        timestamp: new Date().toISOString()
      };
      
      setTransactions(prev => [newTransaction, ...prev]);
      setAmount("");
      
      toast({
        title: "Bridge initiated",
        description: `Bridging ${amount} ${token} from ${getNetworkById(fromNetwork)?.name} to ${getNetworkById(toNetwork)?.name}`
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Bridge failed",
        description: "Failed to initiate bridge transaction"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case "pending":
        return <Clock className="w-4 h-4 text-yellow-600 animate-pulse" />;
      case "failed":
        return <AlertTriangle className="w-4 h-4 text-red-600" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed": return "text-green-600 bg-green-100 dark:text-green-400 dark:bg-green-900/20";
      case "pending": return "text-yellow-600 bg-yellow-100 dark:text-yellow-400 dark:bg-yellow-900/20";
      case "failed": return "text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900/20";
      default: return "text-gray-600 bg-gray-100 dark:text-gray-400 dark:bg-gray-800";
    }
  };

  if (!isConnected) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5" />
            Cross-Chain Bridge
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <Wallet className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">
              Connect your wallet to bridge tokens across chains
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5" />
            Cross-Chain Bridge
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Bridge Form */}
          <div className="space-y-4">
            {/* From Network */}
            <div className="space-y-2">
              <Label htmlFor="from-network">From Network</Label>
              <Select value={fromNetwork} onValueChange={setFromNetwork}>
                <SelectTrigger>
                  <SelectValue placeholder="Select source network" />
                </SelectTrigger>
                <SelectContent>
                  {networks.map(network => (
                    <SelectItem key={network.id} value={network.id}>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{network.icon}</span>
                        <span>{network.name}</span>
                        <Badge variant="secondary" className="text-xs">
                          {network.symbol}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Swap Button */}
            <div className="flex justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={handleSwapNetworks}
                disabled={!fromNetwork || !toNetwork}
              >
                <ArrowDown className="w-4 h-4" />
              </Button>
            </div>

            {/* To Network */}
            <div className="space-y-2">
              <Label htmlFor="to-network">To Network</Label>
              <Select value={toNetwork} onValueChange={setToNetwork}>
                <SelectTrigger>
                  <SelectValue placeholder="Select destination network" />
                </SelectTrigger>
                <SelectContent>
                  {networks.filter(n => n.id !== fromNetwork).map(network => (
                    <SelectItem key={network.id} value={network.id}>
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{network.icon}</span>
                        <span>{network.name}</span>
                        <Badge variant="secondary" className="text-xs">
                          {network.symbol}
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator />

            {/* Amount */}
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <div className="flex gap-2">
                <Input
                  id="amount"
                  placeholder="0.0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  type="number"
                  step="0.01"
                />
                <Select value={token} onValueChange={setToken}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ETH">ETH</SelectItem>
                    <SelectItem value="USDC">USDC</SelectItem>
                    <SelectItem value="USDT">USDT</SelectItem>
                    <SelectItem value="WBTC">WBTC</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Bridge Button */}
            <Button 
              onClick={handleBridge}
              disabled={isLoading || !fromNetwork || !toNetwork || !amount}
              className="w-full"
            >
              {isLoading ? (
                <>Bridging...</>
              ) : (
                <>
                  <ArrowLeftRight className="w-4 h-4 mr-2" />
                  Bridge Tokens
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Transaction History */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Bridge History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length > 0 ? (
            <div className="space-y-3">
              {transactions.map(tx => {
                const fromNet = getNetworkById(tx.fromNetwork);
                const toNet = getNetworkById(tx.toNetwork);
                return (
                  <div key={tx.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{fromNet?.icon}</span>
                        <ArrowLeftRight className="w-3 h-3 text-muted-foreground" />
                        <span className="text-lg">{toNet?.icon}</span>
                      </div>
                      <div>
                        <div className="font-medium text-sm">
                          {tx.amount} {tx.token}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {fromNet?.name} → {toNet?.name}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(tx.status)}>
                        {getStatusIcon(tx.status)}
                        <span className="ml-1 capitalize">{tx.status}</span>
                      </Badge>
                      {tx.txHash && (
                        <Button variant="ghost" size="sm">
                          <ExternalLink className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8">
              <ArrowLeftRight className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No bridge transactions yet</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};