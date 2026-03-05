import { useState } from "react";
import { WalletOnboarding } from "@/components/wallet/WalletOnboarding";
import { Badge } from "@/components/ui/badge";
import { WalletDashboard } from "@/components/wallet/WalletDashboard";
import { SendReceive } from "@/components/wallet/SendReceive";
import { AddressBook } from "@/components/wallet/AddressBook";
import { TransactionHistory } from "@/components/wallet/TransactionHistory";
import { TokenManagement } from "@/components/wallet/TokenManagement";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { useNavigate } from "react-router-dom";
import { Wallet as WalletIcon, Send, BookOpen, History, Settings, Link, ExternalLink, ArrowLeft, Home } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Wallet() {
  const { address, isConnected, isLoading, chainId } = useUnifiedWallet();
  const { connect, isConnecting } = useWalletConnection();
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
      <div className="container mx-auto py-6 space-y-4">
        <BackButton />
        <Alert className="border-primary/50 bg-primary/5">
          <AlertCircle className="h-4 w-4 text-primary" />
          <AlertDescription className="flex items-center justify-between flex-wrap gap-4">
            <div className="space-y-1">
              <strong className="text-base">🦊 Conecte sua Carteira</strong>
              <p className="text-sm">Conecte o MetaMask para começar a usar todas as funcionalidades!</p>
            </div>
            <Button onClick={() => setShowOnboarding(true)} size="sm" variant="default">
              🦊 Connect Wallet
            </Button>
          </AlertDescription>
        </Alert>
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
                {address?.slice(0, 6)}...{address?.slice(-4)}
              </p>
            </div>
          </div>
        </div>
        <Badge variant="default" className="gap-1">
          <Link className="h-3 w-3" />
          On-Chain
          <span className="text-xs opacity-75">({currentNetwork?.name || `Chain ${chainId}`})</span>
        </Badge>
      </div>

      <Alert className="bg-primary/5 border-primary/20">
        <ExternalLink className="h-4 w-4" />
        <AlertDescription>
          <strong>🔗 Modo Non-Custodial:</strong> Saldos e transações são lidos diretamente da blockchain. 
          Todas as operações requerem assinatura via MetaMask.
        </AlertDescription>
      </Alert>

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
