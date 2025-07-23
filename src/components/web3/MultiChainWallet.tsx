import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { multiChainService, SUPPORTED_CHAINS } from "@/services/web3/multiChainService";
import { Zap, ArrowLeftRight, Wallet, Globe, Shield, TrendingUp } from "lucide-react";

export const MultiChainWallet: React.FC = () => {
  const [selectedChain, setSelectedChain] = useState('ethereum');
  const [balance, setBalance] = useState('0.00');
  const [bridgeForm, setBridgeForm] = useState({
    fromChain: 'ethereum',
    toChain: 'polygon',
    token: 'ETH',
    amount: ''
  });
  const [bridgeQuote, setBridgeQuote] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    // Simulate wallet connection
    setIsConnected(true);
    loadBalance();
  }, [selectedChain]);

  const loadBalance = async () => {
    try {
      // Simulate balance fetch
      setBalance((Math.random() * 10).toFixed(4));
    } catch (error) {
      console.error('Failed to load balance:', error);
    }
  };

  const handleChainSwitch = async (chainKey: string) => {
    try {
      const success = await multiChainService.switchChain(chainKey);
      if (success) {
        setSelectedChain(chainKey);
        toast({
          title: "Network Switched",
          description: `Switched to ${SUPPORTED_CHAINS[chainKey].name}`,
        });
      }
    } catch (error) {
      toast({
        title: "Switch Failed",
        description: "Failed to switch network",
        variant: "destructive",
      });
    }
  };

  const getBridgeQuote = async () => {
    try {
      const quote = await multiChainService.getCrossChainQuote(
        bridgeForm.fromChain,
        bridgeForm.toChain,
        bridgeForm.token,
        bridgeForm.amount
      );
      setBridgeQuote(quote);
    } catch (error) {
      toast({
        title: "Quote Failed",
        description: "Failed to get bridge quote",
        variant: "destructive",
      });
    }
  };

  const executeBridge = async () => {
    if (!bridgeQuote) {
      await getBridgeQuote();
      return;
    }

    toast({
      title: "Bridge Initiated",
      description: `Bridging ${bridgeForm.amount} ${bridgeForm.token} from ${bridgeForm.fromChain} to ${bridgeForm.toChain}`,
    });

    // Reset form
    setBridgeForm(prev => ({ ...prev, amount: '' }));
    setBridgeQuote(null);
  };

  const currentChain = SUPPORTED_CHAINS[selectedChain];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Multi-Chain Wallet
          </CardTitle>
          <CardDescription>
            Manage assets across multiple blockchains
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="space-y-2">
              <Label>Current Network</Label>
              <Select value={selectedChain} onValueChange={handleChainSwitch}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SUPPORTED_CHAINS).map(([key, chain]) => (
                    <SelectItem key={key} value={key}>
                      {chain.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Native Balance</Label>
              <div className="text-2xl font-bold text-primary">
                {balance} {currentChain.nativeCurrency.symbol}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Connection Status</Label>
              <Badge variant={isConnected ? "default" : "secondary"}>
                {isConnected ? "Connected" : "Disconnected"}
              </Badge>
            </div>
          </div>

          <Tabs defaultValue="assets" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="assets">Assets</TabsTrigger>
              <TabsTrigger value="bridge">Bridge</TabsTrigger>
              <TabsTrigger value="networks">Networks</TabsTrigger>
            </TabsList>

            <TabsContent value="assets" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Chain Assets</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                        <Wallet className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="font-medium">{currentChain.nativeCurrency.symbol}</div>
                        <div className="text-sm text-muted-foreground">Native Token</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-medium">{balance}</div>
                      <div className="text-sm text-muted-foreground">
                        ${(parseFloat(balance) * 3600).toFixed(2)}
                      </div>
                    </div>
                  </div>

                  {currentChain.supportedTokens.map(token => (
                    <div key={token} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-secondary/50 rounded-full flex items-center justify-center">
                          <TrendingUp className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="font-medium">{token}</div>
                          <div className="text-sm text-muted-foreground">ERC-20</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{(Math.random() * 1000).toFixed(2)}</div>
                        <div className="text-sm text-muted-foreground">
                          ${(Math.random() * 5000).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="bridge" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <ArrowLeftRight className="h-5 w-5" />
                    Cross-Chain Bridge
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>From Chain</Label>
                      <Select value={bridgeForm.fromChain} onValueChange={(value) => 
                        setBridgeForm(prev => ({ ...prev, fromChain: value }))
                      }>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(SUPPORTED_CHAINS).map(([key, chain]) => (
                            <SelectItem key={key} value={key}>
                              {chain.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>To Chain</Label>
                      <Select value={bridgeForm.toChain} onValueChange={(value) => 
                        setBridgeForm(prev => ({ ...prev, toChain: value }))
                      }>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(SUPPORTED_CHAINS).map(([key, chain]) => (
                            <SelectItem key={key} value={key}>
                              {chain.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Token</Label>
                      <Select value={bridgeForm.token} onValueChange={(value) => 
                        setBridgeForm(prev => ({ ...prev, token: value }))
                      }>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ETH">ETH</SelectItem>
                          <SelectItem value="USDC">USDC</SelectItem>
                          <SelectItem value="USDT">USDT</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Amount</Label>
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={bridgeForm.amount}
                        onChange={(e) => setBridgeForm(prev => ({ ...prev, amount: e.target.value }))}
                      />
                    </div>
                  </div>

                  {bridgeQuote && (
                    <Card className="bg-muted/50">
                      <CardContent className="pt-4">
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Bridge Fee:</span>
                            <span>{bridgeQuote.bridgeFee} {bridgeForm.token}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Estimated Time:</span>
                            <span>{bridgeQuote.estimatedTime}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Route:</span>
                            <span>{bridgeQuote.route.join(' → ')}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      onClick={getBridgeQuote}
                      disabled={!bridgeForm.amount}
                    >
                      Get Quote
                    </Button>
                    <Button 
                      onClick={executeBridge}
                      disabled={!bridgeForm.amount}
                      className="flex-1"
                    >
                      <Zap className="h-4 w-4 mr-2" />
                      {bridgeQuote ? 'Execute Bridge' : 'Quote & Bridge'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="networks" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(SUPPORTED_CHAINS).map(([key, chain]) => (
                  <Card key={key} className={selectedChain === key ? "ring-2 ring-primary" : ""}>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        {chain.name}
                        {selectedChain === key && (
                          <Badge variant="default">Active</Badge>
                        )}
                      </CardTitle>
                      <CardDescription>Chain ID: {chain.id}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div>
                          <Label className="text-xs">Native Currency</Label>
                          <div className="font-medium">{chain.nativeCurrency.symbol}</div>
                        </div>
                        <div>
                          <Label className="text-xs">Supported Tokens</Label>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {chain.supportedTokens.map(token => (
                              <Badge key={token} variant="secondary" className="text-xs">
                                {token}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        {selectedChain !== key && (
                          <Button 
                            size="sm" 
                            onClick={() => handleChainSwitch(key)}
                            className="w-full"
                          >
                            <Shield className="h-4 w-4 mr-2" />
                            Switch Network
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};