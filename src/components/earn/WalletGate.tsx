import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, Plus } from "lucide-react";
import { WalletOnboarding } from "@/components/wallet/WalletOnboarding";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { usePrivyWallet } from "@/contexts/PrivyWalletContext";
import { toast } from "sonner";

export const WalletGate = () => {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const { connect, isConnecting } = useWalletConnection();
  const { login: privyLogin } = usePrivyWallet();

  const handleConnect = () => {
    const hasEthereum = typeof window !== 'undefined' && !!(window as any).ethereum;
    if (!hasEthereum) {
      toast.error('MetaMask não encontrado. Instale a extensão no seu navegador.', {
        duration: 5000,
        action: {
          label: 'Instalar',
          onClick: () => window.open('https://metamask.io/download/', '_blank'),
        },
      });
      return;
    }
    connect();
  };

  const handleCreateWallet = () => {
    privyLogin();
  };

  return (
    <>
      <Card className="p-8 text-center">
        <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h2 className="text-2xl font-bold mb-4">Conecte sua Carteira</h2>
        <p className="text-muted-foreground mb-6">
          Você precisa conectar uma carteira para usar as funcionalidades de Earn.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button onClick={handleCreateWallet}>
            <Plus className="h-4 w-4 mr-1" />
            🐳 Create WhAiLe Wallet
          </Button>
          <Button variant="outline" onClick={handleConnect} disabled={isConnecting}>
            {isConnecting ? 'Conectando...' : '🦊 Connect MetaMask'}
          </Button>
        </div>
      </Card>
      <WalletOnboarding open={showOnboarding} onOpenChange={setShowOnboarding} />
    </>
  );
};
