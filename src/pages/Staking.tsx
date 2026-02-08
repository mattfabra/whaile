import { useState, Suspense, lazy } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Loader2, Coins, Sprout, Droplets } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useOnchainStaking } from "@/hooks/useOnchainStaking";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { LockPeriodSelector } from "@/components/staking/LockPeriodSelector";
import { StakingPositionCard } from "@/components/staking/StakingPositionCard";
import { StakingNetworkAlert } from "@/components/staking/StakingNetworkAlert";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";

// Lazy load components for Farming and Liquidity tabs
const FarmingPools = lazy(() => import("@/components/dex/FarmingPools").then(m => ({ default: m.FarmingPools })));
const LiquidityPools = lazy(() => import("@/components/dex/LiquidityPools").then(m => ({ default: m.LiquidityPools })));

const LoadingFallback = () => (
  <div className="space-y-4">
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
);

const Staking = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { signer, address, isConnected } = useUnifiedWallet();
  const { currentNetwork, provider } = useNetwork();
  const chainId = currentNetwork.chainId;

  // Get initial tab from URL params (for redirects from /farming, /liquidity-mining)
  const initialTab = searchParams.get('tab') || 'staking';

  const {
    positions,
    totalStaked,
    isLoading,
    isInitialized,
    lockPeriods,
    stake,
    unstake,
    claimRewards,
    emergencyWithdraw,
    estimateRewards
  } = useOnchainStaking(provider, signer, address, chainId);

  const [selectedLockPeriod, setSelectedLockPeriod] = useState(2); // 180 dias default
  const [stakeAmount, setStakeAmount] = useState('');
  const [estimatedReward, setEstimatedReward] = useState('0');

  const handleBack = () => {
    navigate(-1);
  };

  const handleAmountChange = async (value: string) => {
    setStakeAmount(value);
    if (value && parseFloat(value) > 0) {
      const estimate = await estimateRewards(value, selectedLockPeriod, lockPeriods[selectedLockPeriod].days);
      setEstimatedReward(estimate);
    } else {
      setEstimatedReward('0');
    }
  };

  const handleStake = async () => {
    if (!stakeAmount || parseFloat(stakeAmount) <= 0) {
      toast({
        variant: 'destructive',
        title: 'Valor inválido',
        description: 'Digite um valor válido para fazer staking.'
      });
      return;
    }

    try {
      await stake(stakeAmount, selectedLockPeriod);
      setStakeAmount('');
      setEstimatedReward('0');
    } catch (error) {
      // Error already handled in hook
    }
  };

  if (!isConnected) {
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
          <Button onClick={() => navigate('/wallet')}>
            Conectar Carteira
          </Button>
        </Card>
      </div>
    );
  }

  const selectedPeriod = lockPeriods[selectedLockPeriod];

  return (
    <div className="container mx-auto p-4 pb-20">
      <Button variant="ghost" onClick={handleBack} className="mb-6" size="sm">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">Earn</h1>
        <p className="text-muted-foreground">
          Staking, Farming e Liquidez - ganhe rendimentos com seus ativos
        </p>
      </div>

      <Tabs defaultValue={initialTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-6">
          <TabsTrigger value="staking" className="flex items-center gap-2">
            <Coins className="h-4 w-4" />
            <span className="hidden sm:inline">Staking</span>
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

        {/* Staking Tab */}
        <TabsContent value="staking">
          {!isInitialized ? (
            <Card className="p-8 text-center">
              <h2 className="text-2xl font-bold mb-4">Network não suportada</h2>
              <p className="text-muted-foreground">
                O contrato de staking não está disponível nesta network. 
                Por favor, mude para Sepolia Testnet ou Ethereum Mainnet.
              </p>
            </Card>
          ) : (
            <div className="space-y-8">
              <StakingNetworkAlert />

              {/* Header Stats */}
              <div className="grid gap-4 md:grid-cols-3">
                <Card className="p-6">
                  <div className="text-sm text-muted-foreground mb-2">Total em Staking</div>
                  <div className="text-3xl font-bold text-foreground">
                    {parseFloat(totalStaked).toFixed(4)} WHAI
                  </div>
                </Card>
                
                <Card className="p-6">
                  <div className="text-sm text-muted-foreground mb-2">Posições Ativas</div>
                  <div className="text-3xl font-bold text-primary">
                    {positions.length}
                  </div>
                </Card>

                <Card className="p-6">
                  <div className="text-sm text-muted-foreground mb-2">Rewards Totais</div>
                  <div className="text-3xl font-bold text-accent">
                    {positions.reduce((sum, p) => sum + parseFloat(p.pendingRewards), 0).toFixed(6)} WHAI
                  </div>
                </Card>
              </div>

              {/* Stake Form */}
              <Card className="p-6 space-y-6">
                <div>
                  <h2 className="text-2xl font-bold mb-2">Fazer Staking</h2>
                  <p className="text-muted-foreground">
                    Escolha o período de lock e a quantidade de tokens WHAI para fazer staking
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Período de Lock</label>
                    <LockPeriodSelector
                      periods={lockPeriods}
                      selected={selectedLockPeriod}
                      onSelect={setSelectedLockPeriod}
                    />
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Quantidade (WHAI)</label>
                      <Input
                        type="number"
                        placeholder="0.00"
                        value={stakeAmount}
                        onChange={(e) => handleAmountChange(e.target.value)}
                        disabled={isLoading}
                      />
                    </div>

                    <div>
                      <label className="text-sm font-medium mb-2 block">Rewards Estimados ({selectedPeriod.days} dias)</label>
                      <div className="h-10 flex items-center px-3 bg-muted rounded-md text-accent font-semibold">
                        {parseFloat(estimatedReward).toFixed(6)} WHAI
                      </div>
                    </div>
                  </div>

                  <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">APY</span>
                      <span className="font-semibold text-primary">{selectedPeriod.apy}%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Multiplicador de Rewards</span>
                      <span className="font-semibold text-foreground">{selectedPeriod.multiplier}x</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Período de Lock</span>
                      <span className="font-semibold text-foreground">{selectedPeriod.label}</span>
                    </div>
                  </div>

                  <Button
                    onClick={handleStake}
                    disabled={isLoading || !stakeAmount || parseFloat(stakeAmount) <= 0}
                    className="w-full"
                    size="lg"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Processando...
                      </>
                    ) : (
                      'Fazer Staking'
                    )}
                  </Button>
                </div>
              </Card>

              {/* Positions */}
              <div>
                <h2 className="text-2xl font-bold mb-4">Suas Posições</h2>
                
                {positions.length === 0 ? (
                  <Card className="p-8 text-center">
                    <p className="text-muted-foreground">
                      Você ainda não tem posições de staking. Faça seu primeiro stake acima!
                    </p>
                  </Card>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {positions.map((position) => (
                      <StakingPositionCard
                        key={position.id}
                        position={position}
                        onUnstake={unstake}
                        onClaim={claimRewards}
                        onEmergencyWithdraw={emergencyWithdraw}
                        isLoading={isLoading}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </TabsContent>

        {/* Farming Tab */}
        <TabsContent value="farming">
          <Suspense fallback={<LoadingFallback />}>
            <FarmingPools />
          </Suspense>
        </TabsContent>

        {/* Liquidity Tab */}
        <TabsContent value="liquidity">
          <Suspense fallback={<LoadingFallback />}>
            <LiquidityPools />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Staking;
