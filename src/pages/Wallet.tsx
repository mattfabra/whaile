import { useState } from "react";
import { WalletOnboarding } from "@/components/wallet/WalletOnboarding";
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
import { usePrivyWallet } from "@/contexts/PrivyWalletContext";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { useNavigate } from "react-router-dom";
import { Wallet as WalletIcon, Send, BookOpen, History, Settings, Download, Link, ExternalLink, ArrowLeft, Home } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Wallet() {
  const { address, isConnected, isLoading, walletType, chainId } = useUnifiedWallet();
  const { isLocked, hasWallet } = usePrivyWallet();
  const { connect, isConnecting } = useWalletConnection();
  const { currentNetwork } = useNetwork();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [showUnlock, setShowUnlock] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Botão de voltar sempre visível
  const BackButton = () => (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => navigate('/')}
      className="gap-2"
    >
      <ArrowLeft className="h-4 w-4" />
      <Home className="h-4 w-4" />
      <span className="hidden sm:inline">Voltar para Home</span>
    </Button>
  );

  // Show loading state while checking wallet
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

  // 1. Nenhuma wallet disponível
  if (!hasWallet && !isConnected) {
    return (
      <div className="container mx-auto py-6 space-y-4">
        <BackButton />
        <Alert className="border-primary/50 bg-primary/5">
          <AlertCircle className="h-4 w-4 text-primary" />
          <AlertDescription className="flex items-center justify-between flex-wrap gap-4">
            <div className="space-y-1">
              <strong className="text-base">🐳 Você ainda não tem uma Wallet WhAiLe</strong>
              <p className="text-sm">Crie sua wallet para começar a usar todas as funcionalidades!</p>
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={() => setShowOnboarding(true)} size="sm" variant="default">
                Create Wallet
              </Button>
              <Button onClick={() => {
                const hasEthereum = typeof window !== 'undefined' && !!(window as any).ethereum;
                if (!hasEthereum) {
                  import('sonner').then(({ toast }) => {
                    toast.error('MetaMask não encontrado. Instale a extensão no seu navegador.', {
                      duration: 5000,
                      action: {
                        label: 'Instalar',
                        onClick: () => window.open('https://metamask.io/download/', '_blank'),
                      },
                    });
                  });
                  return;
                }
                connect();
              }} size="sm" variant="outline" disabled={isConnecting}>
                {isConnecting ? 'Conectando...' : 'Connect Wallet'}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
        <WalletOnboarding open={showOnboarding} onOpenChange={setShowOnboarding} />
      </div>
    );
  }

  // 2. Wallet local bloqueada (apenas se não há wallet externa conectada)
  if (isLocked && hasWallet && !isConnected) {
    return (
      <div className="container mx-auto py-6 space-y-6">
        <BackButton />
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

  // 3. Wallet externa desconectada (e não há wallet local disponível)
  if (!isConnected && !address) {
    return (
      <div className="container mx-auto py-6 space-y-4">
        <BackButton />
        <Alert className="border-warning/50 bg-warning/5">
          <AlertCircle className="h-4 w-4 text-warning" />
          <AlertDescription className="flex items-center justify-between flex-wrap gap-4">
            <div className="space-y-1">
              <strong className="text-base">🦊 Carteira Externa Desconectada</strong>
              <p className="text-sm">Conecte sua carteira externa para continuar.</p>
            </div>
            <Button onClick={() => connect()} size="sm" variant="outline">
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
          On-Chain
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

  // Determinar quais tabs mostrar baseado no tipo de wallet
  const showExportTab = walletType === 'whaile'; // Seed phrase só para wallet local

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header com botão de voltar */}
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
        <div className="flex items-center gap-2">
          {getWalletTypeBadge()}
          <GasStation />
        </div>
      </div>

      {/* Alert para modo non-custodial (wallet externa) */}
      {walletType === 'external' && (
        <Alert className="bg-primary/5 border-primary/20">
          <ExternalLink className="h-4 w-4" />
          <AlertDescription>
            <strong>🔗 Modo Non-Custodial:</strong> Saldos e transações são lidos diretamente da blockchain. 
            Todas as operações requerem assinatura via MetaMask. Seed phrase e private keys não são acessíveis.
          </AlertDescription>
        </Alert>
      )}

      {/* Alert para wallet local */}
      {walletType === 'whaile' && (
        <Alert className="bg-secondary/50 border-secondary">
          <WalletIcon className="h-4 w-4" />
          <AlertDescription>
            <strong>🐳 Wallet WhAiLe (Local):</strong> Wallet non-custodial gerenciada localmente. 
            Chaves privadas nunca são enviadas ao servidor. Faça backup da sua seed phrase!
          </AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className={`grid w-full ${showExportTab ? 'grid-cols-6' : 'grid-cols-5'}`}>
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
          {showExportTab && (
            <TabsTrigger value="export" className="gap-2">
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Backup</span>
            </TabsTrigger>
          )}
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

        {showExportTab && (
          <TabsContent value="export">
            <ExportImport />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
