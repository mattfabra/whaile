import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Coins, Droplets, Landmark, LayoutDashboard } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { FluidTabs, type FluidTabItem } from "@/components/ui/fluid-tabs";
import { WalletGate } from "@/components/earn/WalletGate";
import { EarnStaking } from "@/components/earn/EarnStaking";
import { EarnLiquidity } from "@/components/earn/EarnLiquidity";
import { EarnRealYield } from "@/components/earn/EarnRealYield";
import { Posicoes } from "@/components/earn/Posicoes";
import { useLanguage } from "@/contexts/LanguageContext";

const Earn = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isConnected } = useUnifiedWallet();
  const { t } = useLanguage();

  const earnTabs: FluidTabItem[] = [
    { id: "positions", label: t("earn.positions"), icon: LayoutDashboard },
    { id: "staking", label: t("home.staking"), icon: Coins },
    { id: "liquidity", label: t("earn.liquidity"), icon: Droplets },
    { id: "realyield", label: t("earn.rwa"), icon: Landmark },
  ];

  // 'farming' foi unificado em 'liquidity' — qualquer link antigo cai em Liquidez.
  const rawTab = searchParams.get('tab') || 'positions';
  const initialTab = rawTab === 'farming' ? 'liquidity' : rawTab;
  const [activeTab, setActiveTab] = useState(initialTab);

  // Sync tab when URL changes (e.g. Whaile navigating cross-page)
  useEffect(() => {
    const tab = rawTab === 'farming' ? 'liquidity' : rawTab;
    setActiveTab(tab);
  }, [rawTab]);

  if (!isConnected) {
    return (
      <div className="container mx-auto p-4 pb-20 lg:max-w-7xl lg:px-6 lg:py-8">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("common.back")}
        </Button>
        <WalletGate />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 pb-20 lg:max-w-7xl lg:px-6 lg:py-8">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6" size="sm">
        <ArrowLeft className="mr-2 h-4 w-4" />
        {t("common.back")}
      </Button>

      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">{t("earn.invest")}</h1>
        <p className="text-muted-foreground">{t("home.investDesc")}</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <FluidTabs tabs={earnTabs} value={activeTab} />

        <TabsContent value="positions">
          <Posicoes onNavigateTab={setActiveTab} />
        </TabsContent>
        <TabsContent value="staking">
          <EarnStaking onNavigateTab={setActiveTab} />
        </TabsContent>
        <TabsContent value="liquidity">
          <EarnLiquidity />
        </TabsContent>
        <TabsContent value="realyield">
          <EarnRealYield />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Earn;
