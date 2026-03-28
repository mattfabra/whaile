import { useState, Suspense, lazy } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Coins, Sprout, Droplets } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { EarnStaking } from "@/components/earn/EarnStaking";

const FarmingPools = lazy(() => import("@/components/dex/FarmingPools").then(m => ({ default: m.FarmingPools })));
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

  const initialTab = searchParams.get('tab') || 'staking';

  const handleBack = () => {
    navigate(-1);
  };

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto p-4 pb-20">
        <Button variant="ghost" onClick={handleBack} className="mb-6" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar
        </Button>
        <Card className="p-8 text-center">
          <h2 className="text-2xl font-bold mb-4">Conecte sua Carteira</h2>
          <p className="text-muted-foreground mb-6">
            Você precisa conectar uma carteira para usar as funcionalidades de Earn.
          </p>
          <Button onClick={() => navigate('/wallet')}>Conectar Carteira</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button variant="ghost" onClick={handleBack} className="mb-6" size="sm">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Earn</h1>
        <p className="text-muted-foreground">
          Rendimentos, Farming e Liquidez — ganhe com seus ativos
        </p>
      </div>

      <Tabs defaultValue={initialTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="staking" className="flex items-center gap-2">
            <Coins className="h-4 w-4" />
            <span className="hidden sm:inline">Rendimento</span>
          </TabsTrigger>
          <TabsTrigger value="farming" className="flex items-center gap-2">
            <Sprout className="h-4 w-4" />
            <span className="hidden sm:inline">Farming</span>
          </TabsTrigger>
          <TabsTrigger value="liquidity" className="flex items-center gap-2">
            <Droplets className="h-4 w-4" />
            <span className="hidden sm:inline">Liquidez</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="staking">
          <EarnStaking />
        </TabsContent>

        <TabsContent value="farming">
          <Suspense fallback={<LoadingFallback />}>
            <FarmingPools />
          </Suspense>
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
