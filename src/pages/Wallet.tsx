import { useNavigate } from "react-router-dom";
import { ArrowLeft, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function Wallet() {
  const navigate = useNavigate();

  return (
    <div className="container mx-auto py-6 space-y-6">
      <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-2">
        <ArrowLeft className="h-4 w-4" />
        <Home className="h-4 w-4" />
        <span className="hidden sm:inline">Voltar para Home</span>
      </Button>
      <Card className="p-8 text-center max-w-lg mx-auto">
        <h2 className="text-2xl font-bold mb-2">Wallet</h2>
        <p className="text-muted-foreground">
          Sistema de wallet em manutenção.
        </p>
      </Card>
    </div>
  );
}
