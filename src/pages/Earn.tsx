import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Coins, Droplets, Landmark, LayoutDashboard } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WalletGate } from "@/components/earn/WalletGate";
import { EarnStaking } from "@/components/earn/EarnStaking";
import { EarnLiquidity } from "@/components/earn/EarnLiquidity";
import { EarnRealYield } from "@/components/earn/EarnRealYield";
import { Posicoes } from "@/components/earn/Posicoes";

const Earn = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isConnected } = useUnifiedWallet();

  // 'farming' foi unificado em 'liquidity' — qualquer link antigo cai em Liquidez.
  const rawTab = searchParams.get('tab') || 'positions';
  const initialTab = rawTab === 'farming' ? 'liquidity' : rawTab;
  const [activeTab, setActiveTab] = useState(initialTab);

  // Sync tab when URL changes (e.g. Alfred navigating cross-page)
  useEffect(() => {
    const t = rawTab === 'farming' ? 'liquidity' : rawTab;
    setActiveTab(t);
  }, [rawTab]);

  if (!isConnected) {
    return (
      <div className="container mx-auto p-4 pb-20">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6" size="sm">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Voltar
        </Button>
        <WalletGate />
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6" size="sm">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Investir</h1>
        <p className="text-muted-foreground">Staking, Liquidez e Renda Real — ganhe rendimentos com seus ativos</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 mb-6">
          <TabsTrigger value="positions" className="flex items-center gap-1.5">
            <LayoutDashboard className="h-4 w-4" />
            <span className="hidden sm:inline">Posições</span>
          </TabsTrigger>
          <TabsTrigger value="staking" className="flex items-center gap-1.5">
            <Coins className="h-4 w-4" />
            <span className="hidden sm:inline">Staking</span>
          </TabsTrigger>
          <TabsTrigger value="liquidity" className="flex items-center gap-1.5">
            <Droplets className="h-4 w-4" />
            <span className="hidden sm:inline">Liquidez</span>
          </TabsTrigger>
          <TabsTrigger value="realyield" className="flex items-center gap-1.5">
            <Landmark className="h-4 w-4" />
            <span className="hidden sm:inline">Renda Real</span>
          </TabsTrigger>
        </TabsList>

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
