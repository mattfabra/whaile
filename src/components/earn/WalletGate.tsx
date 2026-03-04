import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet } from "lucide-react";
import { WalletOnboarding } from "@/components/wallet/WalletOnboarding";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";

export const WalletGate = () => {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const { connect, isConnecting } = useWalletConnection();

  return (
    <>
      <Card className="p-8 text-center">
        <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h2 className="text-2xl font-bold mb-4">Conecte sua Carteira</h2>
        <p className="text-muted-foreground mb-6">
          Você precisa conectar uma carteira para usar as funcionalidades de Earn.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button onClick={() => setShowOnboarding(true)}>
            Create Wallet
          </Button>
          <Button variant="outline" onClick={() => connect()} disabled={isConnecting}>
            {isConnecting ? 'Conectando...' : 'Connect Wallet'}
          </Button>
        </div>
      </Card>
      <WalletOnboarding open={showOnboarding} onOpenChange={setShowOnboarding} />
    </>
  );
};

