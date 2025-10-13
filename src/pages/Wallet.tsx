import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WalletDashboard } from "@/components/wallet/WalletDashboard";
import { SendReceive } from "@/components/wallet/SendReceive";
import { AddressBook } from "@/components/wallet/AddressBook";
import { TransactionHistory } from "@/components/wallet/TransactionHistory";
import { TokenManagement } from "@/components/wallet/TokenManagement";
import { ExportImport } from "@/components/wallet/ExportImport";
import { GasStation } from "@/components/wallet/GasStation";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { Navigate } from "react-router-dom";
import { Wallet as WalletIcon, Send, BookOpen, History, Settings, Download } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

export default function Wallet() {
  const { address, isConnected, isLoading, walletType } = useUnifiedWallet();
  const [activeTab, setActiveTab] = useState("overview");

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

  // Redirect if no wallet connected
  if (!isConnected || !address) {
    return (
      <div className="container mx-auto py-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Nenhuma wallet conectada. Por favor, conecte uma wallet para continuar.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <WalletIcon className="h-8 w-8" />
          <h1 className="text-3xl font-bold">Wallet</h1>
        </div>
        <GasStation />
      </div>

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
