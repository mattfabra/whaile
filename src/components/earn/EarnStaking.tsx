import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { useOnchainStaking } from "@/hooks/useOnchainStaking";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { useNetwork } from "@/contexts/NetworkContext";
import { LockPeriodSelector } from "@/components/staking/LockPeriodSelector";
import { StakingPositionCard } from "@/components/staking/StakingPositionCard";
import { StakingNetworkAlert } from "@/components/staking/StakingNetworkAlert";
import { useToast } from "@/hooks/use-toast";

export const EarnStaking = () => {
  const { toast } = useToast();
  const { signer, address } = useUnifiedWallet();
  const { currentNetwork, provider } = useNetwork();
  const chainId = currentNetwork.chainId;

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

  const [selectedLockPeriod, setSelectedLockPeriod] = useState(2);
  const [stakeAmount, setStakeAmount] = useState('');
  const [estimatedReward, setEstimatedReward] = useState('0');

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
      toast({ variant: 'destructive', title: 'Valor inválido', description: 'Digite um valor válido para fazer staking.' });
      return;
    }
    try {
      await stake(stakeAmount, selectedLockPeriod);
      setStakeAmount('');
      setEstimatedReward('0');
    } catch (error) {
      // Error handled in hook
    }
  };

  if (!isInitialized) {
    return (
      <Card className="p-8 text-center">
        <h2 className="text-2xl font-bold mb-4">Network não suportada</h2>
        <p className="text-muted-foreground">
          O contrato de staking não está disponível nesta network. 
          Por favor, mude para Sepolia Testnet ou Ethereum Mainnet.
        </p>
      </Card>
    );
  }

  const selectedPeriod = lockPeriods[selectedLockPeriod];

  return (
    <div className="space-y-8">
      <StakingNetworkAlert />

      {/* Resumo do Produto */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-1">WHAI Staking</h3>
        <p className="text-sm text-muted-foreground mb-4">Trave seu token e receba recompensas.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <div className="text-sm text-muted-foreground">Total em Staking</div>
            <div className="text-2xl font-bold">{parseFloat(totalStaked).toFixed(4)} WHAI</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Posições Ativas</div>
            <div className="text-2xl font-bold text-primary">{positions.length}</div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground">Rewards Totais</div>
            <div className="text-2xl font-bold text-accent">
              {positions.reduce((sum, p) => sum + parseFloat(p.pendingRewards), 0).toFixed(6)} WHAI
            </div>
          </div>
        </div>
      </Card>

      {/* Área de Depósito */}
      <Card className="p-6 space-y-6">
        <div>
          <h2 className="text-2xl font-bold mb-2">Travar e Começar</h2>
          <p className="text-muted-foreground">Escolha o período de lock e a quantidade de tokens WHAI</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Período de Lock</label>
            <LockPeriodSelector periods={lockPeriods} selected={selectedLockPeriod} onSelect={setSelectedLockPeriod} />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Quantidade (WHAI)</label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="0.00"
                  value={stakeAmount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  disabled={isLoading}
                  className="flex-1"
                />
                <Button variant="outline" size="sm" className="shrink-0" onClick={() => handleAmountChange('999999')}>
                  Max
                </Button>
              </div>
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
              <span className="text-muted-foreground">Multiplicador</span>
              <span className="font-semibold">{selectedPeriod.multiplier}x</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Período</span>
              <span className="font-semibold">{selectedPeriod.label}</span>
            </div>
          </div>

          <Button onClick={handleStake} disabled={isLoading || !stakeAmount || parseFloat(stakeAmount) <= 0} className="w-full" size="lg">
            {isLoading ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processando...</>) : 'Travar e Começar'}
          </Button>
        </div>
      </Card>

      {/* Posições do Usuário */}
      <div>
        <h2 className="text-2xl font-bold mb-4">Suas Posições</h2>
        {positions.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground">Você ainda não tem posições de staking. Faça seu primeiro stake acima!</p>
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
  );
};
