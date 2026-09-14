import { useState, useEffect, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Loader2, TrendingUp, Info, HandCoins } from 'lucide-react';
import { toast } from 'sonner';
import { PublicKey, Connection, LAMPORTS_PER_SOL } from '@solana/web3.js';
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
import { calculateYieldFee, sendWhaileFeeSOL, saveFeeToDB } from '@/services/solana/whaileFeeService';
import { useKaminoLendingPositions } from '@/hooks/lending/useKaminoLendingPositions';
import { emitOperationReceipt } from "@/utils/operationReceipt";
import { getSolanaRpcUrl } from '@/services/solana/rpc';
import { WalletBalanceHint } from '@/components/common/WalletBalanceHint';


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
  const { address, isConnected } = useUnifiedWallet();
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

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [reservesData, pricesData] = await Promise.all([
        fetchKaminoReserves(),
        fetchTokenPrices(),
      ]);
      setReserves(reservesData);
      setPrices(pricesData);
      setLoading(false);
    };
    load();
  }, []);

  // USDC vive em "Renda Real" (Dólar Rendendo). Aqui só SOL e USDT.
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
    const priceUsd = prices[depositModal] || 1;
    const valueUsd = amount * priceUsd;
    const brl = usdBrlRate || 5.5;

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
          const rpc = getSolanaRpcUrl();
          const conn = new Connection(rpc, 'confirmed');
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
          if (available < amount) {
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
            (hasObligation ? 0.004 : 0.028) + (depositModal === 'SOL' ? amount : 0);
          if (solBalance < solNeeded) {
            toast.error(
              hasObligation
                ? `Você precisa de pelo menos ${solNeeded.toFixed(3)} SOL na carteira para pagar a taxa de rede. Saldo atual: ${solBalance.toFixed(4)} SOL.`
                : `A sua primeira operação no Kamino reserva cerca de 0,025 SOL como caução da conta (devolvida ao encerrar) mais a taxa de rede. Você precisa de ao menos ${solNeeded.toFixed(3)} SOL, saldo atual: ${solBalance.toFixed(4)} SOL.`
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

      // Conferimos o saldo real no protocolo antes de montar a transação.
      // Pedir mais do que existe faz o Kamino recusar e a tela ficava girando.
      let onchainAmount = position?.totalDeposited ?? 0;
      try {
        const { fetchKaminoObligation, invalidateKaminoObligation } = await import('@/services/solana/kaminoKtx');
        invalidateKaminoObligation(address);
        const ob = await fetchKaminoObligation(address);
        if (ob.ok) {
          onchainAmount = ob.deposits.find((d) => d.token === withdrawModal)?.amount ?? 0;
        }
      } catch { /* mantém o valor conhecido */ }

      if (onchainAmount <= 0) {
        toast.error('Não encontramos esta posição no protocolo para resgatar. Atualize a tela e tente de novo.');
        setIsWithdrawing(false);
        loadPositions();
        return;
      }

      // Se o usuário pediu ~todo o saldo (>=99.5%), usamos 'all' on-chain para
      // evitar poeira por juros acumulados entre a leitura do saldo e a tx.
      const requested = Math.min(amount, onchainAmount);
      const isAll = withdrawIsAll || requested >= onchainAmount * 0.995;
      const amountForTx: number | 'all' = isAll ? 'all' : requested;

      if (position && address) {
        const proportionalInvestment = position.totalDeposited * (amount / position.totalDeposited);
        const yieldEarned = Math.max(0, amount - proportionalInvestment);
        const fee = calculateYieldFee(yieldEarned);
        if (fee > 0) {
          try {
            const feeResult = await sendWhaileFeeSOL(address, fee * 0.001, (tx) => signVersionedTx(tx, address));
            const brlAmount = usdBrlRate ? fee * (prices[withdrawModal] || 1) * usdBrlRate : 0;
            await saveFeeToDB(address, 'lending', fee, withdrawModal, brlAmount, feeResult.txHash);
          } catch (e) {
            console.warn('[WhaileFee] Lending fee failed, continuing:', e);
          }
        }
      }

      const tx = await buildKaminoLendingWithdrawTx(new PublicKey(address), withdrawModal, amountForTx as any);
      const signedTx = await signVersionedTx(tx, address);
      const result = await sendKaminoLendingTransaction(signedTx);

      if (result.success) {
        // Ajuste do principal no DB: se resgate total, apaga todas as linhas
        // KAMINO-LENDING-<TOKEN>; se parcial, insere linha negativa para
        // manter o somatório coerente com o valor efetivamente resgatado.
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
        emitOperationReceipt({ kind: 'resgatar', title: isAll ? 'Posição resgatada por completo' : 'Resgate realizado', received: `${isAll ? onchainAmount : requested} ${withdrawModal}`, detail: 'Kamino Lend', txSignature: result.txSignature });
        setWithdrawModal(null);
        setWithdrawAmount('');
        setWithdrawIsAll(false);
        window.dispatchEvent(new CustomEvent('portfolio-updated'));
        loadPositions();

        // Resgate total: conferimos na própria Kamino se sobrou algum resto.
        // Se sobrar, avisamos em vez de deixar o usuário achar que saiu tudo.
        if (isAll) {
          const token = withdrawModal;
          setTimeout(async () => {
            try {
              const { fetchKaminoObligation, invalidateKaminoObligation } = await import('@/services/solana/kaminoKtx');
              invalidateKaminoObligation(address!);
              const ob = await fetchKaminoObligation(address!);
              const left = ob.deposits.find((d) => d.token === token)?.amount || 0;
              if (left > 0.01) {
                toast.warning(`Ficou ${left.toFixed(4)} ${token} na posição`, {
                  description: 'O protocolo não liberou tudo de uma vez. Faça um novo resgate para retirar o restante.',
                });
              }
            } catch { /* silencioso */ }
          }, 9000);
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
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-1">Emprestar</h2>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <div className="p-5 flex items-start gap-3">
          <HandCoins className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
          <p className="text-sm text-muted-foreground leading-relaxed">
            Deposite suas moedas e receba rendimento todos os dias. Você acompanha o rendimento em tempo real
            e pode resgatar o valor emprestado quando quiser.
          </p>
        </div>
      </Card>

      {LENDING_TOKENS_FILTERED.map(token => {
        const reserve = reserves.find(r => r.token === token);
        const tokenInfo = KAMINO_TOKENS[token];
        const copy = TOKEN_COPY[token];
        const apy = reserve?.supplyApy || 0;
        const position = positions.find(p => p.token === token);
        const priceUsd = prices[token] || 1;
        const brl = usdBrlRate || 5.5;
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
                  <Badge variant="secondary" className="font-normal">Ativo</Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Seu {tokenInfo.label} é emprestado via Kamino Lend, gerando rendimento diário. Resgate quando quiser.
              </p>
              <dl className="text-sm divide-y divide-border/60">
                <div className="flex items-center justify-between py-1.5">
                  <dt className="text-muted-foreground">Perfil</dt>
                  <dd className="font-medium">{copy.profile}</dd>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <dt className="text-muted-foreground">Rendimento</dt>
                  <dd className="font-medium">{apy > 0 ? `~${apy.toFixed(1)}% a.a.` : '—'}</dd>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <dt className="text-muted-foreground">Frequência</dt>
                  <dd className="font-medium">{copy.freq}</dd>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <dt className="text-muted-foreground">Moeda</dt>
                  <dd className="font-medium">{copy.currency}</dd>
                </div>
                {isActive && (
                  <div className="flex items-center justify-between py-1.5">
                    <dt className="text-muted-foreground">Seu depósito</dt>
                    <dd className="font-semibold">
                      {position.totalDeposited.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} {token}
                      {usdBrlRate && (
                        <span className="text-muted-foreground font-normal">
                          {' '}(≈ {formatBrl(position.totalDeposited * priceUsd * brl)})
                        </span>
                      )}
                    </dd>
                  </div>
                )}
                {isActive && (
                  <div className="flex items-center justify-between py-1.5">
                    <dt className="text-muted-foreground">Já rendeu</dt>
                    <dd className="font-semibold text-success">
                      {position.principalKnown ? (
                        <>
                          +{position.earningsAmount.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} {token}
                          {usdBrlRate && (
                            <span className="text-muted-foreground font-normal">
                              {' '}(≈ {formatBrl(position.earningsAmount * priceUsd * brl)})
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground font-normal">Calculando</span>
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
                  Emprestar agora
                </Button>
                {isActive && (
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => { setWithdrawModal(token); setWithdrawAmount(''); setWithdrawIsAll(false); }}
                  >
                    Resgatar
                  </Button>
                )}
              </div>
            </Card>
          </div>
        );
      })}


      {/* Deposit Modal */}
      <Dialog open={!!depositModal} onOpenChange={(open) => { if (!open) setDepositModal(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Emprestar {KAMINO_TOKENS[depositModal || '']?.label || depositModal}</DialogTitle>
            <DialogDescription>Informe quanto deseja emprestar.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Valor em {depositModal}</label>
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
                    setDepositAmount(String(depositModal === 'SOL' ? Math.max(0, b - 0.01) : b))
                  }
                />
              )}
              {depositAmount && parseFloat(depositAmount) > 0 && usdBrlRate && (
                <p className="text-xs text-muted-foreground">
                  ≈ {formatBrl(parseFloat(depositAmount) * (prices[depositModal!] || 1) * (usdBrlRate || 5.5))}
                </p>
              )}
            </div>

            {simulation && (
              <div className="rounded-lg border bg-muted/50 p-4 space-y-2">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <span className="font-medium text-sm">Rendimento estimado</span>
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

            <Button className="w-full" onClick={handleDeposit} disabled={isDepositing || !depositAmount}>
              {isDepositing
                ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Processando...</>
                : 'Confirmar empréstimo'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Withdraw Modal */}
      <Dialog open={!!withdrawModal} onOpenChange={(open) => { if (!open) setWithdrawModal(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Resgatar {KAMINO_TOKENS[withdrawModal || '']?.label || withdrawModal}</DialogTitle>
            <DialogDescription>Informe quanto deseja resgatar.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Valor em {withdrawModal}</label>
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
                  Máximo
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
                : 'Confirmar resgate'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
