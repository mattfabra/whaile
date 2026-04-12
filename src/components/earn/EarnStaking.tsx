import { useState, useEffect, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, TrendingUp, ArrowDownToLine, ArrowUpFromLine, Wallet, Info } from "lucide-react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { VersionedTransaction } from "@solana/web3.js";
import { useSolanaStaking, StakingType } from "@/hooks/useSolanaStaking";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { calculateYieldFee, sendWhaileFeeSOL, saveFeeToDB } from '@/services/solana/whaileFeeService';

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface EarnStakingProps {
  onNavigateTab?: (tab: string) => void;
}

export const EarnStaking = ({ onNavigateTab }: EarnStakingProps) => {
  const { walletAddress, isAuthenticated, login } = useUnifiedWallet();
  const { signLegacyTx, signVersionedTx } = useSolanaSign();

  // Wrap signVersionedTx to match the signature expected by useSolanaStaking
  const signTransactionForStaking = useCallback(async (tx: VersionedTransaction): Promise<VersionedTransaction> => {
    return await signVersionedTx(tx, walletAddress ?? undefined);
  }, [signVersionedTx, walletAddress]);

  const {
    classicSolEquivalent,
    premiumSolEquivalent,
    classicEarnings,
    premiumEarnings,
    isLoading,
    isDepositing,
    isWithdrawing,
    deposit,
    withdraw,
    refreshBalances
  } = useSolanaStaking(walletAddress, signTransactionForStaking);

  const [selectedType, setSelectedType] = useState<StakingType>('classic');
  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [activeAction, setActiveAction] = useState<'deposit' | 'withdraw' | null>(null);

  const isBusy = isDepositing || isWithdrawing;
  const { rate: usdBrlRate } = useUsdBrlRate();
  const [solUsdPrice, setSolUsdPrice] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://ugbpfywxmeiiouwjoowz.supabase.co';
    const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc';
    const fetchSolPrice = async () => {
      try {
        const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd');
        const data = await res.json();
        if (!cancelled && data?.solana?.usd) setSolUsdPrice(data.solana.usd);
      } catch {
        // Fallback: derive SOL price from Jupiter proxy quote
        try {
          const res = await fetch(`${SUPABASE_URL}/functions/v1/jupiter-proxy`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_ANON_KEY, 'Authorization': `Bearer ${SUPABASE_ANON_KEY}` },
            body: JSON.stringify({
              endpoint: 'quote',
              params: { inputMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', outputMint: 'So11111111111111111111111111111111111111112', amount: '1000000', slippageBps: 50 }
            })
          });
          const q = await res.json();
          const outAmount = Number(q?.outAmount || 0);
          if (!cancelled && outAmount > 0) setSolUsdPrice(1_000_000_000 / outAmount);
          else if (!cancelled) setSolUsdPrice(180);
        } catch {
          if (!cancelled) setSolUsdPrice(180);
        }
      }
    };
    fetchSolPrice();
    return () => { cancelled = true; };
  }, []);

  const stakingSimulation = useMemo(() => {
    const amount = parseFloat(depositAmount);
    if (!amount || amount <= 0) return null;
    const apy = selectedType === 'classic' ? 0.07 : 0.08;
    const gain1m = amount * (apy / 12);
    const gain6m = amount * (apy / 2);
    const gain1y = amount * apy;
    const brlEquivalent = solUsdPrice && usdBrlRate ? gain1y * solUsdPrice * usdBrlRate : null;
    return { gain1m, gain6m, gain1y, brlEquivalent };
  }, [depositAmount, selectedType, solUsdPrice, usdBrlRate]);

  const handleDeposit = async () => {
    const amount = parseFloat(depositAmount);
    if (!amount || amount <= 0) return;
    try {
      await deposit(selectedType, amount);
      setDepositAmount('');
      setActiveAction(null);
    } catch {}
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    if (!amount || amount <= 0) return;
    try {
      // Calculate yield fee (5% on profit)
      const currentBalance = selectedType === 'classic' ? classicSolEquivalent : premiumSolEquivalent;
      const earnings = selectedType === 'classic' ? classicEarnings : premiumEarnings;
      if (walletAddress && earnings && earnings > 0) {
        const yieldPortion = (amount / currentBalance) * earnings;
        const fee = calculateYieldFee(yieldPortion);
        if (fee > 0) {
          try {
            const solFee = fee; // Already in SOL
            const feeResult = await sendWhaileFeeSOL(walletAddress, solFee, (tx) => signVersionedTx(tx, walletAddress));
            const brlAmount = solUsdPrice && usdBrlRate ? fee * solUsdPrice * usdBrlRate : 0;
            await saveFeeToDB(walletAddress, 'staking', fee, 'SOL', brlAmount, feeResult.txHash);
          } catch (e) {
            console.warn('[WhaileFee] Staking fee failed, continuing:', e);
          }
        }
      }
      await withdraw(selectedType, amount);
      setWithdrawAmount('');
      setActiveAction(null);
    } catch {}
  };

  if (!isAuthenticated) {
    return (
      <Card className="p-8 text-center space-y-4">
        <Wallet className="h-12 w-12 mx-auto text-muted-foreground" />
        <h2 className="text-xl font-bold">Conecte sua carteira Whaile para começar</h2>
        <p className="text-sm text-muted-foreground">
          Você precisa estar conectado para depositar Solana e começar a ganhar rendimentos.
        </p>
        <Button onClick={login} size="lg">Conectar carteira</Button>
      </Card>
    );
  }

  const options = [
    {
      type: 'classic' as StakingType,
      title: 'Rendimento Clássico',
      rate: '~7% ao ano',
      balance: classicSolEquivalent,
      earnings: classicEarnings,
      description: 'Opção estável com rendimento consistente'
    },
    {
      type: 'premium' as StakingType,
      title: 'Rendimento Premium',
      rate: '~8% ao ano',
      balance: premiumSolEquivalent,
      earnings: premiumEarnings,
      description: 'Rendimento otimizado com retorno superior'
    }
  ];

  const totalDeposited = classicSolEquivalent + premiumSolEquivalent;

  const renderEarnings = (earnings: number | null, balance: number) => {
    if (balance <= 0) return null;
    if (earnings === null) {
      return <span className="text-xs text-muted-foreground italic">Calculando...</span>;
    }
    if (earnings > 0) {
      return <span className="text-sm font-semibold text-accent">+{earnings.toFixed(4)} SOL</span>;
    }
    return <span className="text-sm font-semibold text-muted-foreground">0.0000 SOL</span>;
  };

  return (
    <div className="space-y-6">
      {/* Explicação */}
      <Card className="p-5 bg-primary/5 border-primary/20">
        <p className="text-sm text-foreground leading-relaxed">
          Deposite Solana e ela trabalha por você. Seu saldo cresce automaticamente todo dia. 
          Quando quiser resgatar, é só solicitar e receber tudo de volta com os ganhos incluídos.
        </p>
      </Card>

      {/* Resumo */}
      <Card className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Seus Depósitos</h3>
        </div>
        <div className="text-3xl font-bold">{totalDeposited.toFixed(4)} SOL</div>
        <p className="text-sm text-muted-foreground mt-1">Total depositado em rendimento</p>
      </Card>

      {/* Opções de rendimento */}
      <div className="grid gap-4 sm:grid-cols-2">
        {options.map((opt) => {
          const isSelected = selectedType === opt.type;
          return (
            <Card
              key={opt.type}
              className={`p-5 cursor-pointer transition-all border-2 ${
                isSelected ? 'border-primary bg-primary/5' : 'border-transparent hover:border-muted-foreground/20'
              }`}
              onClick={() => { setSelectedType(opt.type); setActiveAction(null); }}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-semibold text-sm">{opt.title}</h4>
                <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-full">
                  {opt.rate}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mb-3">{opt.description}</p>
              <div>
                <div className="text-xs text-muted-foreground">Saldo depositado</div>
                <div className="text-xl font-bold">{opt.balance.toFixed(4)} SOL</div>
              </div>
              {opt.balance > 0 && (
                <div className="mt-2">
                  <div className="text-xs text-muted-foreground">Rendimento acumulado</div>
                  {renderEarnings(opt.earnings, opt.balance)}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Ações */}
      <div className="flex gap-3">
        <Button
          variant={activeAction === 'deposit' ? 'default' : 'outline'}
          className="flex-1"
          onClick={() => setActiveAction(activeAction === 'deposit' ? null : 'deposit')}
          disabled={isBusy}
        >
          <ArrowDownToLine className="h-4 w-4 mr-2" />
          Depositar Solana
        </Button>
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => {
            // Navigate to Posições tab in Earn page
            const tabsEl = document.querySelector('[data-state="active"][role="tabpanel"]');
            const posTab = document.querySelector('[value="positions"]') as HTMLButtonElement | null;
            if (posTab) posTab.click();
          }}
          disabled={isBusy}
        >
          <ArrowUpFromLine className="h-4 w-4 mr-2" />
          Resgatar
        </Button>
      </div>

      {/* Formulário de depósito */}
      {activeAction === 'deposit' && (
        <Card className="p-5 space-y-4">
          <div>
            <h4 className="font-semibold mb-1">Depositar em {options.find(o => o.type === selectedType)?.title}</h4>
            <p className="text-xs text-muted-foreground">
              Rendimento estimado: {options.find(o => o.type === selectedType)?.rate}
            </p>
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">Quantidade (SOL)</label>
            <Input
              type="number"
              placeholder="0.00"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              disabled={isBusy}
              min="0"
              step="0.01"
            />
          </div>
          {stakingSimulation && (
            <div className="p-4 rounded-lg bg-accent/10 border border-accent/20 space-y-2">
              <h5 className="text-sm font-semibold text-foreground">Ganho estimado</h5>
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Em 1 mês</p>
                  <p className="text-sm font-bold text-accent">+{stakingSimulation.gain1m.toFixed(4)} SOL</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Em 6 meses</p>
                  <p className="text-sm font-bold text-accent">+{stakingSimulation.gain6m.toFixed(4)} SOL</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">Em 1 ano</p>
                  <p className="text-sm font-bold text-accent">+{stakingSimulation.gain1y.toFixed(4)} SOL</p>
                </div>
              </div>
              {stakingSimulation.brlEquivalent !== null && (
                <p className="text-xs text-center text-muted-foreground">
                  Equivalente a aproximadamente <span className="font-semibold">R$ {stakingSimulation.brlEquivalent.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span> em 1 ano
                </p>
              )}
              <p className="text-[11px] text-muted-foreground text-center italic">
                Simulação baseada no rendimento estimado. Valores podem variar conforme condições da rede.
              </p>
            </div>
          )}
          <Button
            onClick={handleDeposit}
            disabled={isBusy || !depositAmount || parseFloat(depositAmount) <= 0}
            className="w-full"
            size="lg"
          >
            {isDepositing ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processando...</>
            ) : (
              'Confirmar Depósito'
            )}
          </Button>
        </Card>
      )}

      {/* Formulário de resgate */}
      {activeAction === 'withdraw' && (
        <Card className="p-5 space-y-4">
          <div>
            <h4 className="font-semibold mb-1">Resgatar de {options.find(o => o.type === selectedType)?.title}</h4>
            <p className="text-xs text-muted-foreground">
              Disponível: {(selectedType === 'classic' ? classicSolEquivalent : premiumSolEquivalent).toFixed(4)} SOL
            </p>
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">Quantidade (SOL)</label>
            <div className="flex gap-2">
              <Input
                type="number"
                placeholder="0.00"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                disabled={isBusy}
                min="0"
                step="0.01"
                className="flex-1"
              />
              <Button
                variant="outline"
                size="sm"
                className="shrink-0"
                onClick={() => setWithdrawAmount(
                  (selectedType === 'classic' ? classicSolEquivalent : premiumSolEquivalent).toFixed(4)
                )}
              >
                Max
              </Button>
            </div>
          </div>
          {/* Whaile Fee Info */}
          {(() => {
            const currentBal = selectedType === 'classic' ? classicSolEquivalent : premiumSolEquivalent;
            const earnings = selectedType === 'classic' ? classicEarnings : premiumEarnings;
            const wAmount = parseFloat(withdrawAmount) || 0;
            if (earnings && earnings > 0 && wAmount > 0 && currentBal > 0) {
              const yieldPortion = (wAmount / currentBal) * earnings;
              const fee = calculateYieldFee(yieldPortion);
              if (fee > 0) {
                return (
                  <div className="flex items-center justify-between text-xs border-t border-border/50 pt-2">
                    <span className="text-muted-foreground flex items-center gap-1">
                      Taxa Whaile (5% sobre rendimento)
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger><Info className="h-3 w-3" /></TooltipTrigger>
                          <TooltipContent><p className="text-xs max-w-[200px]">Essa taxa mantém a plataforma funcionando e financia novas funcionalidades</p></TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </span>
                    <span className="font-medium">
                      {fee.toFixed(6)} SOL
                      {solUsdPrice && usdBrlRate && (
                        <span className="text-muted-foreground ml-1">
                          (≈ R$ {(fee * solUsdPrice * usdBrlRate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                        </span>
                      )}
                    </span>
                  </div>
                );
              }
            }
            return null;
          })()}
          <Button
            onClick={handleWithdraw}
            disabled={isBusy || !withdrawAmount || parseFloat(withdrawAmount) <= 0}
            className="w-full"
            size="lg"
          >
            {isWithdrawing ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processando...</>
            ) : (
              'Confirmar Resgate'
            )}
          </Button>
        </Card>
      )}
    </div>
  );
};
