import { Suspense, lazy } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Coins, Droplets } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { EarnStaking } from "@/components/earn/EarnStaking";
import { useLanguage } from "@/contexts/LanguageContext";

const SolanaLiquidityPools = lazy(() => import("@/components/earn/SolanaLiquidityPools").then(m => ({ default: m.SolanaLiquidityPools })));

const LoadingFallback = () => (
  <div className="space-y-4">
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
);

const Staking = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated } = useUnifiedWallet();
  const { t } = useLanguage();

  // 'farming' foi unificado em 'liquidity' — qualquer link antigo cai em Liquidez.
  const rawTab = searchParams.get('tab') || 'staking';
  const initialTab = rawTab === 'farming' ? 'liquidity' : rawTab;

  const handleBack = () => {
    navigate(-1);
  };

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto p-4 pb-20">
        <Button variant="ghost" onClick={handleBack} className="mb-6" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("common.back")}
        </Button>
        <Card className="p-8 text-center">
          <h2 className="text-2xl font-bold mb-4">{t("staking.connectTitle")}</h2>
          <p className="text-muted-foreground mb-6">
            {t("earn.walletGate")}
          </p>
          <Button onClick={() => navigate('/wallet')}>{t("common.connectWallet")}</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button variant="ghost" onClick={handleBack} className="mb-6" size="sm">
        <ArrowLeft className="mr-2 h-4 w-4" />
        {t("common.back")}
      </Button>

      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">{t("staking.pageTitle")}</h1>
        <p className="text-muted-foreground">
          {t("staking.pageSubtitle")}
        </p>
      </div>

      <Tabs defaultValue={initialTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="staking" className="flex items-center gap-2">
            <Coins className="h-4 w-4" />
            <span className="hidden sm:inline">{t("staking.tabYield")}</span>
          </TabsTrigger>
          <TabsTrigger value="liquidity" className="flex items-center gap-2">
            <Droplets className="h-4 w-4" />
            <span className="hidden sm:inline">{t("earn.liquidity")}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="staking">
          <EarnStaking />
        </TabsContent>

        <TabsContent value="liquidity">
          <Suspense fallback={<LoadingFallback />}>
            <SolanaLiquidityPools />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Staking;
