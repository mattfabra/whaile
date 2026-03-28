import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, HandCoins, Wallet } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KaminoLendingTab } from "@/components/lending/KaminoLendingTab";
import { KaminoBorrowTab } from "@/components/lending/KaminoBorrowTab";

const LendingPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'lending';
  const [activeTab, setActiveTab] = useState(initialTab);

  const handleBack = () => {
    if (searchParams.get('from') === 'cryptomarket') {
      navigate('/?openCryptoMarket=true');
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="min-h-screen overflow-y-auto pb-20">
      <div className="container mx-auto p-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          className="flex items-center gap-2 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Button>

        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Empréstimos</h1>
          <p className="text-muted-foreground">
            Ganhe juros emprestando ou pegue dinheiro emprestado usando suas moedas como garantia
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="lending" className="flex items-center gap-2">
              <HandCoins className="h-4 w-4" />
              Emprestar
            </TabsTrigger>
            <TabsTrigger value="borrow" className="flex items-center gap-2">
              <Wallet className="h-4 w-4" />
              Pegar Emprestado
            </TabsTrigger>
          </TabsList>

          <TabsContent value="lending">
            <KaminoLendingTab />
          </TabsContent>
          <TabsContent value="borrow">
            <KaminoBorrowTab />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default LendingPage;
