import { Card } from "@/components/ui/card";
import { Wallet } from "lucide-react";

export const WalletGate = () => {
  return (
    <Card className="p-8 text-center">
      <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
      <h2 className="text-2xl font-bold mb-4">Conecte sua Carteira</h2>
      <p className="text-muted-foreground mb-6">
        Você precisa conectar uma carteira para usar as funcionalidades de Earn.
      </p>
    </Card>
  );
};
