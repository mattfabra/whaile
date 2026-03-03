import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";

export const WalletGate = () => {
  const navigate = useNavigate();

  return (
    <Card className="p-8 text-center">
      <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
      <h2 className="text-2xl font-bold mb-4">Conecte sua Carteira</h2>
      <p className="text-muted-foreground mb-6">
        Você precisa conectar uma carteira para usar as funcionalidades de Earn.
      </p>
      <Button onClick={() => navigate('/wallet')}>
        Conectar Wallet
      </Button>
    </Card>
  );
};
