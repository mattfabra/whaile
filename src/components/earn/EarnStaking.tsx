import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { WalletBalanceHint } from '@/components/common/WalletBalanceHint';
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, TrendingUp, ArrowDownToLine, ArrowUpFromLine, Wallet, Info, Coins } from "lucide-react";
import { useUnifiedWallet } from "@/contexts/UnifiedWalletContext";
import { VersionedTransaction } from "@solana/web3.js";
import { useSolanaStaking, StakingType } from "@/hooks/useSolanaStaking";
import { useUsdBrlRate } from "@/hooks/useUsdBrlRate";
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { StakingConfirmDialog } from '@/components/earn/StakingConfirmDialog';
import { calculateYieldFee, sendWhaileFeeSOL, saveFeeToDB } from '@/services/solana/whaileFeeService';
import { useLiveApyRates } from '@/hooks/useLiveApyRates';

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useLanguage } from "@/contexts/LanguageContext";
import { fillMessage } from "@/lib/i18n/messages";

interface EarnStakingProps {
  onNavigateTab?: (tab: string) => void;
}

export const EarnStaking = ({ onNavigateTab }: EarnStakingProps) => {
  const { t } = useLanguage();
  const { walletAddress, isAuthenticated, login } = useUnifiedWallet();
  const { signLegacyTx, signVersionedTx } = useSolanaSign();
  // Deposit is reviewed in StakingConfirmDialog first, so the embedded wallet skips Privy's prompt.
  const { signVersionedTx: signConfirmedDepositTx } = useSolanaSign({ whaileConfirmed: true });
  const [confirmDepositOpen, setConfirmDepositOpen] = useState(false);
  const depositConfirmedRef = useRef(false);

  // Wrap signVersionedTx to match the signature expected by useSolanaStaking
  const signTransactionForStaking = useCallback(async (tx: VersionedTransaction): Promise<VersionedTransaction> => {
    // Only a deposit confirmed in StakingConfirmDialog skips the wallet prompt;
    // withdrawals from this screen have no review and keep the native prompt.
    const sign = depositConfirmedRef.current ? signConfirmedDepositTx : signVersionedTx;
    return await sign(tx, walletAddress ?? undefined);
  }, [signConfirmedDepositTx, signVersionedTx, walletAddress]);

  // Privy sign-only: o site envia e confirma via RPC HTTP (Evita falso erro do modal do Privy
  // que tenta confirmar via websocket indisponível no proxy RPC).
  const signAndSendForStaking = null;

  const {
    classicBalance,
    premiumBalance,
    classicSolEquivalent,
    premiumSolEquivalent,
    classicEarnings,
    premiumEarnings,
    isLoading,
    isDepositing,
    isWithdrawing,
    deposit,
    withdraw,
    withdrawDelayed,
    claimPendingDelayed,
    pendingDelayed,
    refreshBalances
  } = useSolanaStaking(walletAddress, signTransactionForStaking, signAndSendForStaking);

  const [selectedType, setSelectedType] = useState<StakingType>('classic');
  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [activeAction, setActiveAction] = useState<'deposit' | 'withdraw' | null>(null);

  const isBusy = isDepositing || isWithdrawing;
  const { rate: usdBrlRate } = useUsdBrlRate();
  const liveApy = useLiveApyRates();
  const [solUsdPrice, setSolUsdPrice] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
    const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;
    const fetchSolPrice = async () => {
      try {
        const res = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd');
        const data = await res.json();
        if (!cancelled && data?.solana?.usd) setSolUsdPrice(data.solana.usd);
      } catch {
        // Fallback: derive SOL price from Jupiter proxy quote (env keys only — no hardcoded JWT).
        try {
          if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('missing supabase env');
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
    const apyPct = selectedType === 'classic' ? liveApy.staking.bsol : liveApy.staking.jitosol;
    const apy = (apyPct || 0) / 100;
    const gain1m = amount * (apy / 12);
    const gain6m = amount * (apy / 2);
    const gain1y = amount * apy;
    const brlEquivalent = solUsdPrice && usdBrlRate ? gain1y * solUsdPrice * usdBrlRate : null;
    return { gain1m, gain6m, gain1y, brlEquivalent };
  }, [depositAmount, selectedType, solUsdPrice, usdBrlRate, liveApy]);

  const handleDeposit = async () => {
    const amount = parseFloat(depositAmount);
    if (!amount || amount <= 0) return;
    depositConfirmedRef.current = true;
    try {
      await deposit(selectedType, amount);
      setDepositAmount('');
      setActiveAction(null);
    } catch {} finally {
      depositConfirmedRef.current = false;
      setConfirmDepositOpen(false);
    }
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    if (!amount || amount <= 0) return;
    try {
      // Calculate yield fee (5% on profit)
      const currentBalance = selectedType === 'classic' ? classicSolEquivalent : premiumSolEquivalent;
      const earnings = selectedType === 'classic' ? classicEarnings : premiumEarnings;
      // Se o usuário pediu praticamente tudo (>=99.5% do saldo SOL equivalente),
      // executamos um resgate total on-chain — isso evita poeira por taxa de câmbio
      // bSOL/jitoSOL que cresce continuamente entre a leitura e a tx.
      const isAll = currentBalance > 0 && amount >= currentBalance * 0.995;
      if (walletAddress && earnings && earnings > 0) {
        const yieldPortion = isAll ? earnings : (amount / currentBalance) * earnings;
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
      if (isAll) {
        await withdraw(selectedType, 0, undefined, true); // forceMax
      } else {
        await withdraw(selectedType, amount);
      }
      setWithdrawAmount('');
      setActiveAction(null);
    } catch {}
  };

  if (!isAuthenticated) {
    return (
      <Card className="p-8 text-center space-y-4">
        <Wallet className="h-12 w-12 mx-auto text-muted-foreground" />
        <h2 className="text-xl font-bold">{t("earn.connectWalletTitle")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("earn.connectWalletDesc")}
        </p>
        <Button onClick={login} size="lg">{t("common.connectWallet")}</Button>
      </Card>
    );
  }

  const RESIDUAL_THRESHOLD = 1e-7;

  const handleWithdrawAll = async (type: StakingType) => {
    try {
      await withdraw(type, 0, undefined, true);
    } catch {}
  };

  const fmtApy = (n: number) => (n > 0 ? n.toFixed(1).replace('.', ',') : '—');
  const options = [
    {
      type: 'classic' as StakingType,
      title: 'BlazeStake SOL',
      rate: fillMessage(t("farm.perYearApy"), fmtApy(liveApy.staking.bsol)),
      tokenLabel: 'bSOL',
      tokenBalance: classicBalance,
      balance: classicSolEquivalent,
      earnings: classicEarnings,
      description: ''
    },
    {
      type: 'premium' as StakingType,
      title: 'Jito Staked SOL',
      rate: fillMessage(t("farm.perYearApy"), fmtApy(liveApy.staking.jitosol)),
      tokenLabel: 'JitoSOL',
      tokenBalance: premiumBalance,
      balance: premiumSolEquivalent,
      earnings: premiumEarnings,
      description: ''
    }
  ];


  const totalDeposited = classicSolEquivalent + premiumSolEquivalent;

  const renderEarnings = (earnings: number | null, balance: number) => {
    if (balance <= 0) return null;
    if (earnings === null) {
      return <span className="text-xs text-muted-foreground italic">{t("earn.calculating")}</span>;
    }
    if (earnings > 0) {
      return <span className="text-sm font-semibold text-success">+{earnings.toFixed(4)} SOL</span>;
    }
    return <span className="text-sm font-semibold text-muted-foreground">0.0000 SOL</span>;
  };

  return (
    <div className="space-y-6">
      {/* Explicação */}
      <div>
        <h2 className="text-2xl font-bold">{t("earn.stakingTitle")}</h2>
      </div>
      <Card className="border-primary/20 bg-primary/5">
        <div className="p-5 flex items-start gap-3">
          <Coins className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
          <p className="text-sm text-muted-foreground leading-relaxed">
            {t("earn.stakingIntro")}
          </p>
        </div>
      </Card>

      {/* Resumo */}
      <Card className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">{t("earn.yourDeposits")}</h3>
        </div>
        <div className="text-3xl font-bold">{totalDeposited.toFixed(4)} SOL</div>
        <p className="text-sm text-muted-foreground mt-1">{t("earn.totalDepositedYield")}</p>
      </Card>

      {/* Opções de rendimento */}
      <div className="grid gap-4 sm:grid-cols-2">
        {options.map((opt) => {
          const isSelected = selectedType === opt.type;
          const hasResidual = opt.tokenBalance > RESIDUAL_THRESHOLD;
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
              {opt.description && <p className="text-xs text-muted-foreground mb-3">{opt.description}</p>}
              <div>
                <div className="text-xs text-muted-foreground">{t("common.depositedBalance")}</div>
                <div className="text-xl font-bold">{opt.balance.toFixed(4)} SOL</div>
                {hasResidual && (
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    {opt.tokenBalance.toFixed(4)} {opt.tokenLabel}
                  </div>
                )}
              </div>
              {opt.balance > 0 && (
                <div className="mt-2">
                  <div className="text-xs text-muted-foreground">{t("common.earningsAccrued")}</div>
                  {renderEarnings(opt.earnings, opt.balance)}
                </div>
              )}
              {hasResidual && (
                <div className="mt-3 space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    disabled={isBusy}
                    onClick={(e) => { e.stopPropagation(); handleWithdrawAll(opt.type); }}
                  >
                    {isWithdrawing ? (
                      <><Loader2 className="mr-2 h-3 w-3 animate-spin" />{t("earn.redeeming")}</>
                    ) : (
                      <><ArrowUpFromLine className="mr-2 h-3 w-3" />{t("earn.redeemInstant")}</>
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-xs"
                    disabled={isBusy}
                    onClick={(e) => {
                      e.stopPropagation();
                      void withdrawDelayed(opt.type, opt.tokenBalance).catch(() => {});
                    }}
                  >
                    {t("earn.delayedUnstakeBtn")}
                  </Button>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {pendingDelayed.length > 0 && (
        <Card className="p-5 space-y-3">
          <h3 className="font-semibold">{t("earn.pendingUnstakesTitle")}</h3>
          <p className="text-xs text-muted-foreground">
            {t("earn.pendingUnstakesBody")}
          </p>
          {pendingDelayed.map((pending) => (
            <div key={pending.id} className="flex items-center justify-between gap-3 border border-border rounded-lg p-3">
              <div className="text-sm">
                <div className="font-medium">{pending.product === 'premium' ? 'Jito' : 'BlazeStake'}</div>
                <div className="text-xs text-muted-foreground break-all">{pending.stakeAccount}</div>
              </div>
              <Button
                size="sm"
                disabled={isBusy}
                onClick={() => { void claimPendingDelayed(pending).catch(() => {}); }}
              >
                {t("earn.withdrawSol")}
              </Button>
            </div>
          ))}
        </Card>
      )}

      {/* Ações */}
      <div className="flex gap-3">
        <Button
          variant={activeAction === 'deposit' ? 'default' : 'outline'}
          className="flex-1"
          onClick={() => setActiveAction(activeAction === 'deposit' ? null : 'deposit')}
          disabled={isBusy}
        >
          <ArrowDownToLine className="h-4 w-4 mr-2" />
          {t("earn.depositSolana")}
        </Button>
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => {
            if (onNavigateTab) onNavigateTab('positions');
          }}
          disabled={isBusy}
        >
          <ArrowUpFromLine className="h-4 w-4 mr-2" />
          {t("common.redeem")}
        </Button>
      </div>

      {/* Formulário de depósito */}
      {activeAction === 'deposit' && (
        <Card className="p-5 space-y-4">
          <div>
            <h4 className="font-semibold mb-1">{t("earn.depositInto")} {options.find(o => o.type === selectedType)?.title}</h4>
            <p className="text-xs text-muted-foreground">
              {t("earn.estimatedYieldLabel")}: {options.find(o => o.type === selectedType)?.rate}
            </p>
          </div>
          <div>
            <label className="text-sm font-medium mb-2 block">{t("earn.amountSol")}</label>
            <Input
              type="number"
              placeholder="0.00"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              disabled={isBusy}
              min="0"
              step="0.01"
            />
            <WalletBalanceHint
              symbol="SOL"
              className="mt-2"
              onUseMax={(b) => {
                const usable = b - 0.01;
                if (usable <= 0) {
                  toast.error(t("toast.insufficientSolStake"), {
                    description: t("toast.insufficientSolStakeDesc"),
                  });
                  return;
                }
                setDepositAmount(String(Number(usable.toFixed(6))));
              }}
            />
          </div>
          {stakingSimulation && (
            <div className="p-4 rounded-lg bg-accent/10 border border-accent/20 space-y-2">
              <h5 className="text-sm font-semibold text-foreground">{t("earn.estGain")}</h5>
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">{t("farm.in1Month")}</p>
                  <p className="text-sm font-bold text-success">+{stakingSimulation.gain1m.toFixed(4)} SOL</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">{t("farm.in6Months")}</p>
                  <p className="text-sm font-bold text-success">+{stakingSimulation.gain6m.toFixed(4)} SOL</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">{t("farm.in1Year")}</p>
                  <p className="text-sm font-bold text-success">+{stakingSimulation.gain1y.toFixed(4)} SOL</p>
                </div>
              </div>
              {stakingSimulation.brlEquivalent !== null && (
                <p className="text-xs text-center text-muted-foreground">
                  {t("earn.equivApprox")}{" "}
                  <span className="font-semibold">R$ {stakingSimulation.brlEquivalent.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>{" "}
                  {t("earn.in1YearShort")}
                </p>
              )}
              <p className="text-[11px] text-muted-foreground text-center italic">
                {t("earn.stakingSimDisclaimer")}
              </p>
            </div>
          )}
          <Button
            onClick={() => setConfirmDepositOpen(true)}
            disabled={isBusy || !depositAmount || parseFloat(depositAmount) <= 0}
            className="w-full"
            size="lg"
          >
            {isDepositing ? (
              <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t("common.processing")}</>
            ) : (
              t("earn.confirmDeposit")
            )}
          </Button>
        </Card>
      )}

      <StakingConfirmDialog
        open={confirmDepositOpen}
        amountSol={depositAmount}
        productTitle={options.find(o => o.type === selectedType)?.title ?? ''}
        receiveSymbol={selectedType === 'classic' ? 'bSOL' : 'JitoSOL'}
        rateLabel={options.find(o => o.type === selectedType)?.rate}
        busy={isDepositing}
        onConfirm={() => { void handleDeposit(); }}
        onCancel={() => setConfirmDepositOpen(false)}
      />
    </div>
  );
};
