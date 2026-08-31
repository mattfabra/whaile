import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, HandCoins, Wallet, Clock } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KaminoLendingTab } from "@/components/lending/KaminoLendingTab";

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
          <h1 className="text-3xl font-bold">Empréstimos</h1>
        </div>

        <Card className="border-primary/20 bg-primary/5 mb-6">
          <div className="p-5 flex items-start gap-3">
            <HandCoins className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
            <p className="text-sm text-muted-foreground leading-relaxed">
              Empreste seus tokens e receba juros todos os dias. Você acompanha o rendimento em tempo real
              e pode resgatar o valor emprestado quando quiser.
            </p>
          </div>
        </Card>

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
            <Card className="p-10 text-center space-y-4 bg-muted/40 border-dashed">
              <div className="flex justify-center">
                <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center">
                  <Clock className="h-7 w-7 text-muted-foreground" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">Disponível em breve</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  A opção de pegar emprestado com garantia ainda está em preparação. Enquanto isso, você pode emprestar seus tokens na aba "Emprestar".
                </p>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default LendingPage;
