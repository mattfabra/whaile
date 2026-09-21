import { useNavigate } from "react-router-dom";
import { ArrowLeft, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MyWalletContent } from "@/components/wallet/MyWalletPanel";

export default function Wallet() {
  const navigate = useNavigate();

  return (
    <div className="container mx-auto max-w-lg px-4 py-6 space-y-6 lg:max-w-4xl lg:px-6 lg:py-8">
      <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-2">
        <ArrowLeft className="h-4 w-4" />
        <Home className="h-4 w-4" />
        <span className="hidden sm:inline">Voltar para Home</span>
      </Button>

      <main className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Minha Carteira</h1>
          <p className="text-sm text-muted-foreground">Gerencie sua Whaile Wallet</p>
        </div>
        <MyWalletContent variant="page" />
      </main>
    </div>
  );
}
