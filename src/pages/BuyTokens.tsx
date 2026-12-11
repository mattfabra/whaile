import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { QuickTrade } from "@/components/trading/QuickTrade";

const BuyTokens = () => {
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Comprar ações e criptos - Whaile";
  }, []);

  return (
    <div className="container mx-auto p-4 pb-20 lg:max-w-6xl lg:px-6 lg:py-8">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6" size="sm">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Comprar ações e criptos</h1>
        <p className="text-muted-foreground">
          Criptomoedas e xStocks, via Jupiter
        </p>
      </div>

      <div className="max-w-xl lg:max-w-3xl">
        <QuickTrade />
      </div>
    </div>
  );
};

export default BuyTokens;
