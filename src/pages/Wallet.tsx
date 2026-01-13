import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { WalletDashboard } from "@/components/wallet/WalletDashboard";
import { SendReceive } from "@/components/wallet/SendReceive";
import { AddressBook } from "@/components/wallet/AddressBook";
import { TransactionHistory } from "@/components/wallet/TransactionHistory";
import { TokenManagement } from "@/components/wallet/TokenManagement";
import { ExportImport } from "@/components/wallet/ExportImport";
import { GasStation } from "@/components/wallet/GasStation";
import { LockedWalletView } from "@/components/wallet/LockedWalletView";
import { WalletUnlock } from "@/components/wallet/WalletUnlock";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useLocalWallet } from "@/contexts/LocalWalletContext";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { useNavigate } from "react-router-dom";
import { Wallet as WalletIcon, Send, BookOpen, History, Settings, Download, Link, ExternalLink } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Wallet() {
  const { address, isConnected, isLoading, walletType, chainId } = useUnifiedWallet();
  const { isLocked, hasWallet } = useLocalWallet();
  const { connect } = useWalletConnection();
  const { currentNetwork } = useNetwork();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [showUnlock, setShowUnlock] = useState(false);

  // Show loading state while checking wallet
  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center space-y-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto" />
            <p className="text-sm text-muted-foreground">Verificando wallet...</p>
          </div>
        </div>
      </div>
    );
  }

  // 1. Wallet não criada
  if (!hasWallet && !isConnected) {
    return (
      <div className="container mx-auto py-6">
        <Alert className="border-primary/50 bg-primary/5">
          <AlertCircle className="h-4 w-4 text-primary" />
          <AlertDescription className="flex items-center justify-between flex-wrap gap-4">
            <div className="space-y-1">
              <strong className="text-base">🐳 Você ainda não tem uma Wallet WhAiLe</strong>
              <p className="text-sm">Crie sua wallet para começar a usar todas as funcionalidades!</p>
            </div>
            <Button onClick={() => navigate('/wallet')} size="sm" variant="default">
              Criar Wallet
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // 2. Wallet bloqueada - mostrar view limitada
  if (isLocked && hasWallet) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <WalletIcon className="h-8 w-8" />
            <h1 className="text-3xl font-bold">Wallet</h1>
          </div>
        </div>
        
        <LockedWalletView onUnlock={() => setShowUnlock(true)} />
        
        <WalletUnlock open={showUnlock} onOpenChange={setShowUnlock} />
      </div>
    );
  }

  // 3. Wallet externa desconectada
  if (!isConnected && !address) {
    return (
      <div className="container mx-auto py-6">
        <Alert className="border-warning/50 bg-warning/5">
          <AlertCircle className="h-4 w-4 text-warning" />
          <AlertDescription className="flex items-center justify-between flex-wrap gap-4">
            <div className="space-y-1">
              <strong className="text-base">🦊 Carteira Externa Desconectada</strong>
              <p className="text-sm">Conecte sua carteira externa para continuar.</p>
            </div>
            <Button onClick={connect} size="sm" variant="outline">
              Conectar Carteira
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const getWalletTypeBadge = () => {
    if (walletType === 'external') {
      return (
        <Badge variant="default" className="gap-1">
          <Link className="h-3 w-3" />
          MetaMask
          <span className="text-xs opacity-75">({currentNetwork?.name || `Chain ${chainId}`})</span>
        </Badge>
      );
    }
    return (
      <Badge variant="secondary" className="gap-1">
        <WalletIcon className="h-3 w-3" />
        WhAiLe Wallet
      </Badge>
    );
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <WalletIcon className="h-8 w-8" />
          <div>
            <h1 className="text-3xl font-bold">Wallet</h1>
            <p className="text-sm text-muted-foreground">
              {address?.slice(0, 6)}...{address?.slice(-4)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getWalletTypeBadge()}
          <GasStation />
        </div>
      </div>

      {walletType === 'external' && (
        <Alert className="bg-primary/5 border-primary/20">
          <ExternalLink className="h-4 w-4" />
          <AlertDescription>
            <strong>Modo Non-Custodial:</strong> Saldos e transações são lidos diretamente da blockchain. 
            Todas as operações requerem assinatura via MetaMask.
          </AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-6">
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
          <TabsTrigger value="export" className="gap-2">
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">Export</span>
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

        <TabsContent value="export">
          <ExportImport />
        </TabsContent>
      </Tabs>
    </div>
  );
}
