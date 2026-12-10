import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, HandCoins, Wallet, Clock } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FluidTabs, type FluidTabItem } from "@/components/ui/fluid-tabs";
import { KaminoLendingTab } from "@/components/lending/KaminoLendingTab";
import { useLanguage } from "@/contexts/LanguageContext";

const LendingPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { t } = useLanguage();
  const initialTab = searchParams.get('tab') || 'lending';
  const [activeTab, setActiveTab] = useState(initialTab);

  const lendingTabs: FluidTabItem[] = [
    { id: "lending", label: t("lending.lend"), icon: HandCoins },
    { id: "borrow", label: t("lending.borrow"), icon: Wallet },
  ];

  const handleBack = () => {
    if (searchParams.get('from') === 'cryptomarket') {
      navigate('/?openCryptoMarket=true');
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="min-h-screen overflow-y-auto pb-20">
      <div className="container mx-auto p-4 lg:max-w-6xl lg:px-6 lg:py-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          className="flex items-center gap-2 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("common.back")}
        </Button>

        <div className="mb-6">
          <h1 className="text-3xl font-bold">{t("lending.title")}</h1>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <FluidTabs label={t("lending.sections")} tabs={lendingTabs} value={activeTab} />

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
                <h3 className="text-lg font-semibold">{t("lending.comingSoon")}</h3>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  A opção de pegar emprestado com garantia ainda está em preparação. Enquanto isso, você pode emprestar seus tokens na aba "{t("lending.lend")}".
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
