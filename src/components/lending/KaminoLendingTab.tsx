import { useState, useEffect, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/responsive-dialog';
import { Loader2, TrendingUp, Info, HandCoins } from 'lucide-react';
import { toast } from 'sonner';
import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getAssociatedTokenAddressSync, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { supabase } from '@/integrations/supabase/client';
import { recordPendingLending, clearPendingLending } from '@/lib/lending/pendingLendingLedger';
import { addLendingBasis, reduceLendingBasis } from '@/lib/lending/lendingBasisLedger';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { getLogoForSymbol, getBrandColor } from '@/config/tokenLogos';

import {
  KAMINO_TOKENS, LENDING_TOKENS, fetchKaminoReserves, fetchTokenPrices,
  buildKaminoLendingDepositTx, buildKaminoLendingWithdrawTx, sendKaminoLendingTransaction,
  type KaminoReserveInfo,
} from '@/services/solana/kaminoLendingService';
import { calculateYieldFee, saveFeeToDB } from '@/services/solana/whaileFeeService';
import { invalidateKaminoObligation } from '@/services/solana/kaminoKtx';
import { useKaminoLendingPositions, markLendingPositionClosed } from '@/hooks/lending/useKaminoLendingPositions';
import { emitOperationReceipt } from "@/utils/operationReceipt";
import { getSolanaConnection } from '@/services/solana/rpc';
import { WalletBalanceHint } from '@/components/common/WalletBalanceHint';
import { JupiterEarnCard } from '@/components/earn/rwa/JupiterEarnCard';
import { WhaileLoading } from '@/components/whaile/WhaileLoading';
import { lendingUiBalance } from '@/lib/lending/lendingUiBalance';
import { fetchLendingDisplayPrices } from '@/services/crypto/lendingDisplayPrices';
import { useLanguage } from '@/contexts/LanguageContext';


const TOKEN_COPY: Record<string, { profile: string; freq: string; currency: string }> = {
  USDC: { profile: 'Conservador', freq: 'Diária', currency: 'Dólar (USDC)' },
  USDT: { profile: 'Conservador', freq: 'Diária', currency: 'Dólar (USDT)' },
  SOL:  { profile: 'Moderado',    freq: 'Diária', currency: 'Solana (SOL)' },
};

const TokenLogo: React.FC<{ symbol: string }> = ({ symbol }) => {
  const [failed, setFailed] = useState(false);
  const logo = getLogoForSymbol(symbol);
  if (logo && !failed) {
    return (
      <img
        src={logo}
        alt={symbol}
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-8 h-8 rounded-full object-contain bg-background shrink-0"
      />
    );
  }
  return (
    <div
      className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-primary/10"
      style={getBrandColor(symbol) ? { backgroundColor: `${getBrandColor(symbol)}20` } : undefined}
    >
      <span className="text-[10px] font-bold text-foreground">{(symbol || '?').slice(0, 3)}</span>
    </div>
  );
};

export function KaminoLendingTab() {
  const { t } = useLanguage();
  const { address, isConnected, solBalance, tokens, isLoadingBalance } = useUnifiedWallet();
  const { signVersionedTx } = useSolanaSign();
  const { rate: usdBrlRate } = useUsdBrlRate();

  const [reserves, setReserves] = useState<KaminoReserveInfo[]>([]);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const { positions: onchainPositions, refresh: refreshPositions } =
    useKaminoLendingPositions(address);
  const [loading, setLoading] = useState(true);
  const [depositModal, setDepositModal] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [isDepositing, setIsDepositing] = useState(false);
  const [withdrawModal, setWithdrawModal] = useState<string | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawIsAll, setWithdrawIsAll] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const depositBalance = depositModal === 'SOL' ? solBalance : depositModal
    ? tokens.filter(t => t.mint === KAMINO_TOKENS[depositModal]?.mint).reduce((sum, t) => sum + t.amount, 0)
    : null;
  const depositUi = lendingUiBalance(Number(depositAmount), depositBalance, isLoadingBalance || !isConnected);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [reservesData, pricesData] = await Promise.all([
        fetchKaminoReserves(),
        fetchLendingDisplayPrices(fetchTokenPrices),
      ]);
      setReserves(reservesData);
      setPrices(pricesData);
      setLoading(false);
    };
    load();
  }, []);

  useEffect(() => {
    if (!depositModal) return;
    let active = true;
    void fetchLendingDisplayPrices(fetchTokenPrices).then(next => {
      if (active) setPrices(next);
    });
    return () => { active = false; };
  }, [depositModal]);

  // New USDC product cannot use the legacy mint-aggregated KTX builder.
  const LENDING_TOKENS_FILTERED = LENDING_TOKENS.filter((t) => t !== 'USDC');
  // Posição por token: única fonte é on-chain (obligation via kamino-ktx).
  const positions = onchainPositions
    .filter((p) => p.token !== 'USDC')
    .map((p) => ({
      token: p.token,
      totalDeposited: p.amount,
      earningsAmount: p.earningsAmount,
      principal: p.principal,
      principalKnown: p.principalKnown,
    }));
  const loadPositions = refreshPositions;


  const simulation = useMemo(() => {
    if (!depositModal || !depositAmount) return null;
    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount <= 0) return null;
    const reserve = reserves.find(r => r.token === depositModal);
    const apy = reserve?.supplyApy || 0;
    const effectiveApy = apy > 0 ? apy / 100 : 0.05;
    const priceUsd = prices[depositModal];
    if (!Number.isFinite(priceUsd) || !(priceUsd > 0) || !usdBrlRate) return null;
    const valueUsd = amount * priceUsd;
    const brl = usdBrlRate;

    return {
      month1: valueUsd * (effectiveApy / 12) * brl,
      month6: valueUsd * (effectiveApy / 2) * brl,
      year1: valueUsd * effectiveApy * brl,
    };
  }, [depositModal, depositAmount, reserves, prices, usdBrlRate]);

  const handleDeposit = async () => {
    if (!address || !depositModal || !depositAmount) return;
    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount <= 0) { toast.error('Valor inválido'); return; }

    setIsDepositing(true);
    try {
      // Pre-flight: validar saldo do token na carteira para evitar erro 0x1 (insufficient funds)
      const tokenInfo = KAMINO_TOKENS[depositModal];
      if (tokenInfo) {
        try {
          const conn = getSolanaConnection();
          const owner = new PublicKey(address);
          let available = 0;
          if (depositModal === 'SOL') {
            const lamports = await conn.getBalance(owner);
            available = lamports / LAMPORTS_PER_SOL;
          } else {
            const mint = new PublicKey(tokenInfo.mint);
            const ata = getAssociatedTokenAddressSync(mint, owner, false, TOKEN_PROGRAM_ID);
            try {
              const bal = await conn.getTokenAccountBalance(ata);
              available = bal.value.uiAmount || 0;
            } catch {
              available = 0;
            }
          }
          // Compara em unidades mínimas: uiAmount do RPC pode vir como
          // 8.270582999999 e bloquear quem usa o saldo exato.
          const unit = 10 ** (tokenInfo.decimals || 6);
          if (Math.round(available * unit) < Math.round(amount * unit)) {
            toast.error(
              `Saldo de ${tokenInfo.label} insuficiente. Você tem ${available.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} ${tokenInfo.label} disponível.`
            );
            setIsDepositing(false);
            return;
          }

          // Pré-checagem de SOL: a primeira operação no Kamino cria a conta da
          // posição (obligation) e exige ~0,025 SOL de caução + taxa de rede.
          const solLamports = await conn.getBalance(owner);
          const solBalance = solLamports / LAMPORTS_PER_SOL;
          const hasObligation = positions.some((p) => p.totalDeposited > 0);
          const solNeeded =
            depositModal === 'SOL' ? amount + 0.028 : hasObligation ? 0.004 : 0.028;
          if (solBalance < solNeeded) {
            toast.error(
              'Saldo insuficiente para depósito e taxas. É necessário manter ao menos 0,03 SOL livre para caução e taxas na rede Solana.'
            );
            setIsDepositing(false);
            return;
          }
        } catch (e) {
          console.warn('[KaminoLending] balance check failed, prosseguindo:', e);
        }
      }


      const tx = await buildKaminoLendingDepositTx(new PublicKey(address), depositModal, amount);
      const signedTx = await signVersionedTx(tx, address);
      const result = await sendKaminoLendingTransaction(signedTx);

      if (result.success) {
        const previousPosition = positions.find((position) => position.token === depositModal);
        recordPendingLending(address, depositModal, amount, previousPosition?.totalDeposited || 0);
        addLendingBasis(address, depositModal, amount);
        await supabase.from('rwa_investments' as any).insert({
          wallet_address: address,
          asset: `KAMINO-LENDING-${depositModal}`,
          amount_usdc: amount,
          amount_usdy: amount,
          tx_hash: result.txSignature || null,
        });
        emitOperationReceipt({ kind: 'emprestar', sent: `${amount} ${depositModal}`, detail: 'Kamino Lend', txSignature: result.txSignature });
        setDepositModal(null);
        setDepositAmount('');
        invalidateKaminoObligation(address);
        window.dispatchEvent(new CustomEvent('portfolio-updated'));
        loadPositions();
      } else {
        toast.error(result.error || 'Erro ao depositar');
      }
    } catch (error: any) {
      toast.error(error.message || 'Erro ao depositar');
    } finally {
      setIsDepositing(false);
    }
  };

  const handleWithdraw = async () => {
    if (!address || !withdrawModal || !withdrawAmount) return;
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount <= 0) { toast.error('Valor inválido'); return; }

    setIsWithdrawing(true);
    try {
      const position = positions.find(p => p.token === withdrawModal);
      const { executeKaminoWithdraw } = await import('@/services/solana/kaminoWithdrawAll');

      const knownAmount = position?.totalDeposited ?? amount;
      const isAllRequested = withdrawIsAll || amount >= knownAmount * 0.995;

      const result = await executeKaminoWithdraw({
        wallet: address,
        token: withdrawModal,
        amount: isAllRequested ? 'all' : amount,
        recordedAmount: position?.totalDeposited || 0,
        sign: (tx) => signVersionedTx(tx, address),
      });

      const isAll = isAllRequested;
      const requested = Math.min(amount, result.onchainBefore || amount);

      if (result.success && result.alreadyClosed) {
        // Posição já liquidada no protocolo: só limpamos o estado local.
        invalidateKaminoObligation(address);
        markLendingPositionClosed(address, withdrawModal);
        clearPendingLending(address, withdrawModal);
        reduceLendingBasis(address, withdrawModal, 'all');
        try {
          await supabase.from('rwa_investments' as any).delete()
            .eq('wallet_address', address).eq('asset', `KAMINO-LENDING-${withdrawModal}`);
        } catch (_) { /* ignore */ }
        toast.success('Posição já resgatada por completo', { description: 'Não há mais saldo desta posição no protocolo.' });
        setWithdrawModal(null);
        setWithdrawAmount('');
        setWithdrawIsAll(false);
        window.dispatchEvent(new CustomEvent('portfolio-updated'));
        loadPositions();
      } else if (result.success) {
        // Ajuste do principal no DB: se resgate total, apaga todas as linhas
        // KAMINO-LENDING-<TOKEN>; se parcial, insere linha negativa para
        // manter o somatório coerente com o valor efetivamente resgatado.
        // Taxa registrada só no banco: o resgate pede UMA única assinatura.
        if (position) {
          const withdrawn = isAll ? (result.onchainBefore || amount) : requested;
          const yieldEarned = Math.max(0, withdrawn - Math.min(withdrawn, position.totalDeposited));
          const fee = calculateYieldFee(yieldEarned);
          if (fee > 0) {
            const brlAmount = usdBrlRate ? fee * (prices[withdrawModal] || 1) * usdBrlRate : 0;
            saveFeeToDB(address, 'lending', fee, withdrawModal, brlAmount).catch(() => {});
          }
        }
        invalidateKaminoObligation(address);
        if (isAll) markLendingPositionClosed(address, withdrawModal);
        clearPendingLending(address, withdrawModal);
        reduceLendingBasis(address, withdrawModal, isAll ? 'all' : requested);
        try {
          if (isAll) {
            await supabase
              .from('rwa_investments' as any)
              .delete()
              .eq('wallet_address', address)
              .eq('asset', `KAMINO-LENDING-${withdrawModal}`);
          } else {
            await supabase
              .from('rwa_investments' as any)
              .insert({
                wallet_address: address,
                asset: `KAMINO-LENDING-${withdrawModal}`,
                amount_usdc: -requested,
                amount_usdy: -requested,
                tx_hash: result.txSignature || null,
              });
          }
        } catch (e) {
          console.warn('[KaminoLending] falha ao ajustar principal no DB:', e);
        }
        emitOperationReceipt({ kind: 'resgatar', title: isAll ? 'Posição resgatada por completo' : 'Resgate realizado', received: `${isAll ? result.onchainBefore : requested} ${withdrawModal}`, detail: 'Kamino Lend', txSignature: result.txSignature });
        setWithdrawModal(null);
        setWithdrawAmount('');
        setWithdrawIsAll(false);
        window.dispatchEvent(new CustomEvent('portfolio-updated'));
        loadPositions();

        if (isAll && result.leftover > 1e-6) {
          toast.warning(`Ficou ${result.leftover.toFixed(6)} ${withdrawModal} na posição`, {
            description: 'Esse valor continua seu, guardado na posição. Faça um novo resgate para retirá-lo.',
          });
        }
      } else {
        toast.error(result.error || 'Erro ao resgatar');
      }
    } catch (error: any) {
      const raw = String(error?.message || '');
      const noPosition = /obligation|not found|no deposit|reserve/i.test(raw);
      toast.error(
        noPosition
          ? 'Não encontramos esta posição no protocolo para resgatar. Atualize a tela e tente de novo.'
          : (raw || 'Erro ao resgatar'),
      );

    } finally {
      setIsWithdrawing(false);
    }
  };

  const formatBrl = (val: number) =>
    val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  if (!isConnected) {
    return (
      <Card className="p-8 text-center bg-muted/40">
        <p className="text-muted-foreground">Conecte sua carteira Whaile para começar</p>
      </Card>
    );
  }

  if (loading) {
    return (
      <WhaileLoading text={t("lending.loading")} />
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-1">{t("lending.lend")}</h2>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <div className="p-5 flex items-start gap-3">
          <HandCoins className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
          <p className="text-sm text-muted-foreground leading-relaxed">
{t("lending.lendDesc")}
          </p>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <JupiterEarnCard />
      {LENDING_TOKENS_FILTERED.map(token => {
        const reserve = reserves.find(r => r.token === token);
        const tokenInfo = KAMINO_TOKENS[token];
        const copy = TOKEN_COPY[token];
        const apy = reserve?.supplyApy || 0;
        const position = positions.find(p => p.token === token);
        const priceUsd = prices[token];
        const brl = usdBrlRate;
        const isActive = !!position && position.totalDeposited > 0;

        return (
          <div key={token} className="space-y-3">
            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <TokenLogo symbol={token} />
                  <h4 className="font-semibold">{tokenInfo.label}</h4>
                </div>
                {isActive && (
                  <Badge variant="secondary" className="font-normal">{t("common.active")}</Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                {t("lending.yourTokenPrefix")} {tokenInfo.label} {t("lending.tokenDesc")}
              </p>
              <dl className="text-sm divide-y divide-border/60">
                <div className="flex items-center justify-between py-1.5">
                  <dt className="text-muted-foreground">{t("common.profile")}</dt>
                  <dd className="font-medium">{copy.profile === "Conservador" ? t("memory.choiceConservative") : t("memory.choiceModerate")}</dd>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <dt className="text-muted-foreground">{t("common.yield")}</dt>
                  <dd className="font-medium">{apy > 0 ? `~${apy.toFixed(1)}% ${t("common.perYear")}` : '—'}</dd>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <dt className="text-muted-foreground">{t("common.frequency")}</dt>
                  <dd className="font-medium">{t("common.daily")}</dd>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <dt className="text-muted-foreground">{t("common.currency")}</dt>
                  <dd className="font-medium">{token === "SOL" ? "Solana (SOL)" : token === "USDT" ? "USD (USDT)" : t("lending.dollarUsdc")}</dd>
                </div>
                {isActive && (
                  <div className="flex items-center justify-between py-1.5">
                    <dt className="text-muted-foreground">{t("common.yourDeposit")}</dt>
                    <dd className="font-semibold">
                      {position.totalDeposited.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} {token}
                      {brl && priceUsd > 0 && Number.isFinite(priceUsd) && (
                        <span className="text-muted-foreground font-normal">
                          {' '}(≈ {formatBrl(position.totalDeposited * priceUsd * brl)})
                        </span>
                      )}
                    </dd>
                  </div>
                )}
                {isActive && (
                  <div className="flex items-center justify-between py-1.5">
                    <dt className="text-muted-foreground">{t("lending.alreadyEarned")}</dt>
                    <dd className="font-semibold text-success">
                      {position.principalKnown ? (
                        <>
                          +{position.earningsAmount.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} {token}
                          {brl && priceUsd > 0 && Number.isFinite(priceUsd) && (
                            <span className="text-muted-foreground font-normal">
                              {' '}(≈ {formatBrl(position.earningsAmount * priceUsd * brl)})
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground font-normal">{t("lending.calculating")}</span>
                      )}
                    </dd>
                  </div>
                )}
              </dl>


              <div className="flex gap-2">
                <Button
                  className="flex-1"
                  onClick={() => { setDepositModal(token); setDepositAmount(''); }}
                >
                  {t("common.lendNow")}
                </Button>
                {isActive && (
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => { setWithdrawModal(token); setWithdrawAmount(''); setWithdrawIsAll(false); }}
                  >
                    {t("common.redeem")}
                  </Button>
                )}
              </div>
            </Card>
          </div>
        );
      })}
      </div>


      {/* Deposit Modal */}
      <Dialog open={!!depositModal} onOpenChange={(open) => { if (!open) setDepositModal(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("lending.lendToken")} {KAMINO_TOKENS[depositModal || '']?.label || depositModal}</DialogTitle>
            <DialogDescription>Informe quanto deseja emprestar.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("lending.amountIn")} {depositModal}</label>
              <Input
                type="number"
                placeholder="0.00"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                min="0"
                step="any"
                disabled={isDepositing}
              />
              {depositModal && (
                <WalletBalanceHint
                  symbol={depositModal}
                  onUseMax={(b) =>
                    setDepositAmount(
                      depositModal === 'SOL'
                        ? String(Number(Math.max(0, b - 0.03).toFixed(4)))
                        : String(Math.floor(b * 1e6 + 1e-6) / 1e6)
                    )
                  }
                />
              )}
              {depositAmount && parseFloat(depositAmount) > 0 && (
                <p className="text-xs text-muted-foreground">
                  {usdBrlRate && Number.isFinite(prices[depositModal || '']) && prices[depositModal || ''] > 0
                    ? `≈ ${formatBrl(parseFloat(depositAmount) * prices[depositModal || ''] * usdBrlRate)}`
                    : 'Cotação em reais indisponível no momento.'}
                </p>
              )}
            </div>

            {simulation && (
              <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <span className="font-medium text-sm">{t("common.estimatedYield")}</span>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Em 1 mês:</span>
                    <span className="font-medium text-primary">+{formatBrl(simulation.month1)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Em 6 meses:</span>
                    <span className="font-medium text-primary">+{formatBrl(simulation.month6)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Em 1 ano:</span>
                    <span className="font-medium text-primary">+{formatBrl(simulation.year1)}</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground pt-1">
                  Valores podem variar conforme as condições do mercado.
                </p>
              </div>
            )}

            {depositUi.insufficient && <p role="alert" className="text-sm text-destructive">Saldo insuficiente de {depositModal} para emprestar.</p>}
            <Button className="w-full" onClick={handleDeposit} disabled={isDepositing || depositUi.disabled}>
              {isDepositing
                ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Processando...</>
                : t("lending.confirmLend")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Withdraw Modal */}
      <Dialog open={!!withdrawModal} onOpenChange={(open) => { if (!open) setWithdrawModal(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("lending.redeemToken")} {KAMINO_TOKENS[withdrawModal || '']?.label || withdrawModal}</DialogTitle>
            <DialogDescription>Informe quanto deseja resgatar.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t("lending.amountIn")} {withdrawModal}</label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="0.00"
                  value={withdrawAmount}
                  onChange={(e) => { setWithdrawAmount(e.target.value); setWithdrawIsAll(false); }}
                  min="0"
                  step="any"
                  disabled={isWithdrawing}
                />
                <Button
                  type="button" variant="outline" size="sm" disabled={isWithdrawing}
                  onClick={() => {
                    const pos = positions.find(p => p.token === withdrawModal);
                    if (pos) { setWithdrawAmount(String(pos.totalDeposited)); setWithdrawIsAll(true); }
                  }}
                >
                  {t("common.max")}
                </Button>
              </div>

              {(() => {
                const wAmount = parseFloat(withdrawAmount) || 0;
                const pos = positions.find(p => p.token === withdrawModal);
                if (!pos || wAmount <= 0) return null;
                const proportionalInvestment = pos.totalDeposited * (wAmount / pos.totalDeposited);
                const yieldEarned = Math.max(0, wAmount - proportionalInvestment);
                const fee = calculateYieldFee(yieldEarned);
                if (fee <= 0) return null;
                return (
                  <div className="flex items-center justify-between text-xs border-t border-border/50 pt-2 mt-2">
                    <span className="text-muted-foreground flex items-center gap-1">
                      Taxa Whaile (5% sobre juros)
                      <TooltipProvider><Tooltip><TooltipTrigger><Info className="h-3 w-3" /></TooltipTrigger>
                        <TooltipContent><p className="text-xs max-w-[200px]">Mantém a plataforma funcionando e financia novas funcionalidades.</p></TooltipContent>
                      </Tooltip></TooltipProvider>
                    </span>
                    <span className="font-medium">
                      {fee.toLocaleString('pt-BR', { minimumFractionDigits: 4 })} {withdrawModal}
                    </span>
                  </div>
                );
              })()}
            </div>

            <Button className="w-full" onClick={handleWithdraw} disabled={isWithdrawing || !withdrawAmount}>
              {isWithdrawing
                ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Resgatando...</>
                : t("lending.confirmRedeem")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
