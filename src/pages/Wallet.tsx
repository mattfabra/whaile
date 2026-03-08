import { useState } from "react";
import { WalletOnboarding } from "@/components/wallet/WalletOnboarding";
import { Badge } from "@/components/ui/badge";
import { WalletDashboard } from "@/components/wallet/WalletDashboard";
import { SendReceive } from "@/components/wallet/SendReceive";
import { AddressBook } from "@/components/wallet/AddressBook";
import { TransactionHistory } from "@/components/wallet/TransactionHistory";
import { TokenManagement } from "@/components/wallet/TokenManagement";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { usePrivyWallet } from "@/contexts/PrivyWalletContext";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { useNavigate } from "react-router-dom";
import { Wallet as WalletIcon, Send, BookOpen, History, Settings, Link, ExternalLink, ArrowLeft, Home, Plus, ArrowRightLeft, Layers, TrendingUp } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { SolanaNetworkIndicator } from "@/components/wallet/SolanaNetworkIndicator";

export default function Wallet() {
  const { address, isConnected, isLoading, chainId, walletType } = useUnifiedWallet();
  const { login: privyLogin } = usePrivyWallet();
  const { connect: connectMetaMask, isConnecting } = useWalletConnection();
  const { currentNetwork } = useNetwork();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [showOnboarding, setShowOnboarding] = useState(false);

  const BackButton = () => (
    <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-2">
      <ArrowLeft className="h-4 w-4" />
      <Home className="h-4 w-4" />
      <span className="hidden sm:inline">Voltar para Home</span>
    </Button>
  );

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <BackButton />
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center space-y-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            <p className="text-sm text-muted-foreground">Verificando wallet...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <BackButton />
        <Card className="p-8 text-center max-w-lg mx-auto">
          <WalletIcon className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-2xl font-bold mb-2">Bem-vindo ao My Wallet</h2>
          <p className="text-muted-foreground mb-6">
            Crie uma wallet ou conecte uma existente para visualizar seus ativos e operar na DEX.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" onClick={() => privyLogin()} className="gap-2">
              <Plus className="h-4 w-4" />
              🐳 Create WhAiLe Wallet
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                const hasEthereum = typeof window !== 'undefined' && !!(window as any).ethereum;
                if (!hasEthereum) {
                  setShowOnboarding(true);
                  return;
                }
                connectMetaMask();
              }}
              disabled={isConnecting}
              className="gap-2"
            >
              🦊 {isConnecting ? 'Conectando...' : 'Connect MetaMask'}
            </Button>
          </div>
        </Card>
        <WalletOnboarding open={showOnboarding} onOpenChange={setShowOnboarding} />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <BackButton />
          <div className="flex items-center gap-3">
            <WalletIcon className="h-8 w-8" />
            <div>
              <h1 className="text-3xl font-bold">My Wallet</h1>
              <p className="text-sm text-muted-foreground">
                {walletType === 'whaile' ? '🐳 WhAiLe Wallet' : '🦊 MetaMask'} · {address?.slice(0, 6)}...{address?.slice(-4)}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SolanaNetworkIndicator />
          <Badge variant="default" className="gap-1">
            <Link className="h-3 w-3" />
            On-Chain
            <span className="text-xs opacity-75">({currentNetwork?.name || `Chain ${chainId}`})</span>
          </Badge>
        </div>
      </div>

      <Alert className="bg-primary/5 border-primary/20">
        <ExternalLink className="h-4 w-4" />
        <AlertDescription>
          <strong>🔗 Modo Non-Custodial:</strong> Saldos e transações são lidos diretamente da blockchain. 
          Todas as operações requerem assinatura via {walletType === 'whaile' ? 'WhAiLe Wallet' : 'MetaMask'}.
        </AlertDescription>
      </Alert>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Button variant="outline" className="h-16 flex-col gap-1" onClick={() => navigate('/')}>
          <ArrowRightLeft className="h-5 w-5" />
          <span className="text-xs">Swap</span>
        </Button>
        <Button variant="outline" className="h-16 flex-col gap-1" onClick={() => navigate('/earn')}>
          <Layers className="h-5 w-5" />
          <span className="text-xs">Add Liquidity</span>
        </Button>
        <Button variant="outline" className="h-16 flex-col gap-1" onClick={() => navigate('/earn')}>
          <TrendingUp className="h-5 w-5" />
          <span className="text-xs">Stake</span>
        </Button>
        <Button variant="outline" className="h-16 flex-col gap-1" onClick={() => navigate('/earn')}>
          <TrendingUp className="h-5 w-5" />
          <span className="text-xs">Farm</span>
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview" className="gap-2">
            <WalletIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Overview</span>
          </TabsTrigger>
          <TabsTrigger value="send" className="gap-2">
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Send</span>
          </TabsTrigger>
          <TabsTrigger value="addresses" className="gap-2">
            <BookOpen className="h-4 w-4" />
            <span className="hidden sm:inline">Addresses</span>
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History className="h-4 w-4" />
            <span className="hidden sm:inline">History</span>
          </TabsTrigger>
          <TabsTrigger value="tokens" className="gap-2">
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Tokens</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <WalletDashboard onSendClick={() => setActiveTab("send")} />
        </TabsContent>
        <TabsContent value="send">
          <SendReceive />
        </TabsContent>
        <TabsContent value="addresses">
          <AddressBook />
        </TabsContent>
        <TabsContent value="history">
          <TransactionHistory />
        </TabsContent>
        <TabsContent value="tokens">
          <TokenManagement />
        </TabsContent>
      </Tabs>
    </div>
  );
}
