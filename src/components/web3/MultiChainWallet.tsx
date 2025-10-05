import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Wallet, Copy, ExternalLink, RefreshCw, Send, ArrowUpDown } from 'lucide-react';
import { useLocalWallet } from '@/contexts/LocalWalletContext';
import { multiChainService, SUPPORTED_CHAINS } from '@/services/web3/multiChainService';
import { useToast } from '@/hooks/use-toast';

interface TokenBalance {
  symbol: string;
  balance: string;
  value: number;
  address?: string;
}

export const MultiChainWallet = () => {
  const { address, isLocked, hasWallet } = useLocalWallet();
  const isConnected = !isLocked && hasWallet;
  const account = address;
  const { toast } = useToast();
  const [selectedChain, setSelectedChain] = useState('ethereum');
  const [nativeBalance, setNativeBalance] = useState('0');
  const [tokenBalances, setTokenBalances] = useState<TokenBalance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [bridgeForm, setBridgeForm] = useState({
    fromChain: 'ethereum',
    toChain: 'polygon',
    token: 'ETH',
    amount: ''
  });

  useEffect(() => {
    if (isConnected && account) {
      loadWalletData();
    }
  }, [isConnected, account, selectedChain]);

  const loadWalletData = async () => {
    if (!account) return;
    
    setIsLoading(true);
    try {
      // Load native balance
      const balance = await multiChainService.getBalance(account, selectedChain);
      setNativeBalance(balance);

      // Load token balances (simulated for now)
      const tokens = SUPPORTED_CHAINS[selectedChain].supportedTokens.map(symbol => ({
        symbol,
        balance: (Math.random() * 1000).toFixed(4),
        value: Math.random() * 5000
      }));
      setTokenBalances(tokens);
    } catch (error) {
      console.error('Error loading wallet data:', error);
      toast({
        title: "Erro",
        description: "Falha ao carregar dados da carteira",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleChainSwitch = async (chainKey: string) => {
    try {
      setIsLoading(true);
      const success = await multiChainService.switchChain(chainKey);
      if (success) {
        setSelectedChain(chainKey);
        toast({
          title: "Rede alterada",
          description: `Conectado à ${SUPPORTED_CHAINS[chainKey].name}`
        });
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Falha ao trocar de rede",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyAddress = () => {
    if (account) {
      navigator.clipboard.writeText(account);
      toast({
        title: "Endereço copiado",
        description: "Endereço da carteira copiado para área de transferência"
      });
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (!isConnected) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Wallet className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Carteira não conectada</h3>
          <p className="text-muted-foreground text-center mb-4">
            Conecte sua carteira para visualizar seus ativos multi-chain
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Wallet Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5" />
              Carteira Multi-Chain
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                {SUPPORTED_CHAINS[selectedChain].name}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => loadWalletData()}
                disabled={isLoading}
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <div>
                <p className="text-sm text-muted-foreground">Endereço</p>
                <p className="font-mono text-sm">{formatAddress(account || '')}</p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={copyAddress}>
                  <Copy className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" asChild>
                  <a
                    href={`${SUPPORTED_CHAINS[selectedChain].explorerUrl}/address/${account}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">Saldo Nativo</p>
                <p className="font-semibold">
                  {parseFloat(nativeBalance).toFixed(4)} {SUPPORTED_CHAINS[selectedChain].nativeCurrency.symbol}
                </p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">Tokens</p>
                <p className="font-semibold">{tokenBalances.length} ativos</p>
              </div>
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground">Valor Total</p>
                <p className="font-semibold">
                  ${tokenBalances.reduce((sum, token) => sum + token.value, 0).toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Wallet Tabs */}
      <Tabs defaultValue="assets" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="assets">Ativos</TabsTrigger>
          <TabsTrigger value="bridge">Bridge</TabsTrigger>
          <TabsTrigger value="networks">Redes</TabsTrigger>
        </TabsList>

        <TabsContent value="assets" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Tokens</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {/* Native Token */}
                <div className="flex items-center justify-between p-3 rounded-lg border">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-xs font-bold">
                        {SUPPORTED_CHAINS[selectedChain].nativeCurrency.symbol}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium">{SUPPORTED_CHAINS[selectedChain].nativeCurrency.symbol}</p>
                      <p className="text-sm text-muted-foreground">Token Nativo</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{parseFloat(nativeBalance).toFixed(4)}</p>
                    <p className="text-sm text-muted-foreground">
                      ${(parseFloat(nativeBalance) * 2000).toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* ERC-20 Tokens */}
                {tokenBalances.map((token, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center">
                        <span className="text-xs font-bold">{token.symbol[0]}</span>
                      </div>
                      <div>
                        <p className="font-medium">{token.symbol}</p>
                        <p className="text-sm text-muted-foreground">ERC-20</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{token.balance}</p>
                      <p className="text-sm text-muted-foreground">${token.value.toFixed(2)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="bridge" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowUpDown className="h-5 w-5" />
                Cross-Chain Bridge
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Rede de Origem</label>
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
                <div>
                  <label className="text-sm font-medium">Rede de Destino</label>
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

              <div>
                <label className="text-sm font-medium">Token</label>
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

              <div>
                <label className="text-sm font-medium">Quantidade</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="0.0"
                    className="flex-1 px-3 py-2 border rounded-md"
                    value={bridgeForm.amount}
                    onChange={(e) => setBridgeForm(prev => ({ ...prev, amount: e.target.value }))}
                  />
                  <Button variant="outline" size="sm">
                    Max
                  </Button>
                </div>
              </div>

              <Button className="w-full" disabled={!bridgeForm.amount}>
                <Send className="h-4 w-4 mr-2" />
                Iniciar Bridge
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="networks" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(SUPPORTED_CHAINS).map(([key, chain]) => (
              <Card key={key} className={selectedChain === key ? 'ring-2 ring-primary' : ''}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold">{chain.name}</h3>
                    <Badge variant={selectedChain === key ? 'default' : 'secondary'}>
                      {selectedChain === key ? 'Ativa' : 'Disponível'}
                    </Badge>
                  </div>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <p>Chain ID: {chain.id}</p>
                    <p>Moeda: {chain.nativeCurrency.symbol}</p>
                    <p>Tokens: {chain.supportedTokens.length}</p>
                  </div>
                  {selectedChain !== key && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full mt-3"
                      onClick={() => handleChainSwitch(key)}
                      disabled={isLoading}
                    >
                      Conectar
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};