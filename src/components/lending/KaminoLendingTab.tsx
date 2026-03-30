import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, TrendingUp, Info } from 'lucide-react';
import { toast } from 'sonner';
import { PublicKey } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useWallets } from '@privy-io/react-auth';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { supabase } from '@/integrations/supabase/client';
import { signVersionedTransaction } from '@/services/solana/signTransaction';
import {
  KAMINO_TOKENS, LENDING_TOKENS, fetchKaminoReserves, fetchTokenPrices,
  buildKaminoLendingDepositTx, buildKaminoLendingWithdrawTx, sendKaminoLendingTransaction,
  type KaminoReserveInfo,
} from '@/services/solana/kaminoLendingService';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { calculateYieldFee, sendWhaileFeeSOL, saveFeeToDB } from '@/services/solana/whaileFeeService';

interface LendingPosition {
  token: string;
  totalDeposited: number;
  depositCount: number;
}

export function KaminoLendingTab() {
  const { address, isConnected } = useUnifiedWallet();
  const { wallets } = useWallets();
  const { rate: usdBrlRate } = useUsdBrlRate();

  const [reserves, setReserves] = useState<KaminoReserveInfo[]>([]);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [positions, setPositions] = useState<LendingPosition[]>([]);
  const [loading, setLoading] = useState(true);
  const [depositModal, setDepositModal] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [isDepositing, setIsDepositing] = useState(false);
  const [withdrawModal, setWithdrawModal] = useState<string | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  // Fetch reserves and prices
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

  // Fetch user positions from Supabase
  useEffect(() => {
    if (!address) { setPositions([]); return; }
    const loadPositions = async () => {
      const { data } = await supabase
        .from('rwa_investments')
        .select('*')
        .eq('wallet_address', address)
        .like('asset', 'KAMINO-LENDING-%');
      if (data && data.length > 0) {
        const grouped: Record<string, LendingPosition> = {};
        for (const row of data) {
          const token = row.asset.replace('KAMINO-LENDING-', '');
          if (!grouped[token]) grouped[token] = { token, totalDeposited: 0, depositCount: 0 };
          grouped[token].totalDeposited += row.amount_usdc;
          grouped[token].depositCount++;
        }
        setPositions(Object.values(grouped));
      } else {
        setPositions([]);
      }
    };
    loadPositions();
  }, [address]);

  // Simulation calculations
  const simulation = useMemo(() => {
    if (!depositModal || !depositAmount) return null;
    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount <= 0) return null;
    const reserve = reserves.find(r => r.token === depositModal);
    const apy = reserve?.supplyApy || 0;
    const effectiveApy = apy > 0 ? apy / 100 : 0.05; // 5% fallback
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
      const tx = await buildKaminoLendingDepositTx(new PublicKey(address), depositModal, amount);
      const signedTx = await signVersionedTransaction(tx, wallets as any[]);
      const result = await sendKaminoLendingTransaction(signedTx);

      if (result.success) {
        await supabase.from('rwa_investments' as any).insert({
          wallet_address: address,
          asset: `KAMINO-LENDING-${depositModal}`,
          amount_usdc: amount,
          amount_usdy: amount,
          tx_hash: result.txSignature || null,
        });
        toast.success('Depósito realizado com sucesso!');
        setDepositModal(null);
        setDepositAmount('');
        window.dispatchEvent(new CustomEvent('portfolio-updated'));
        // Refresh positions
        const { data } = await supabase
          .from('rwa_investments')
          .select('*')
          .eq('wallet_address', address)
          .like('asset', 'KAMINO-LENDING-%');
        if (data) {
          const grouped: Record<string, LendingPosition> = {};
          for (const row of data) {
            const token = row.asset.replace('KAMINO-LENDING-', '');
            if (!grouped[token]) grouped[token] = { token, totalDeposited: 0, depositCount: 0 };
            grouped[token].totalDeposited += row.amount_usdc;
            grouped[token].depositCount++;
          }
          setPositions(Object.values(grouped));
        }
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
      // Calculate and collect yield fee (5% on interest earned)
      const position = positions.find(p => p.token === withdrawModal);
      if (position && address) {
        const proportionalInvestment = position.totalDeposited * (amount / position.totalDeposited);
        const yieldEarned = Math.max(0, amount - proportionalInvestment);
        const fee = calculateYieldFee(yieldEarned);
        if (fee > 0) {
          try {
            const feeResult = await sendWhaileFeeSOL(address, fee * 0.001, signVersionedTransaction, wallets as any[]);
            const brlAmount = usdBrlRate ? fee * (prices[withdrawModal] || 1) * usdBrlRate : 0;
            await saveFeeToDB(address, 'lending', fee, withdrawModal, brlAmount, feeResult.txHash);
          } catch (e) {
            console.warn('[WhaileFee] Lending fee failed, continuing:', e);
          }
        }
      }

      const tx = await buildKaminoLendingWithdrawTx(new PublicKey(address), withdrawModal, amount);
      const signedTx = await signVersionedTransaction(tx, wallets as any[]);
      const result = await sendKaminoLendingTransaction(signedTx);

      if (result.success) {
        toast.success('Resgate realizado com sucesso!');
        setWithdrawModal(null);
        setWithdrawAmount('');
        window.dispatchEvent(new CustomEvent('portfolio-updated'));
      } else {
        toast.error(result.error || 'Erro ao resgatar');
      }
    } catch (error: any) {
      toast.error(error.message || 'Erro ao resgatar');
    } finally {
      setIsWithdrawing(false);
    }
  };

  const formatBrl = (val: number) =>
    val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  if (!isConnected) {
    return (
      <Card className="bg-muted">
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground text-lg">Conecte sua carteira Whaile para começar</p>
        </CardContent>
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
    <div className="space-y-6">
      <div className="text-center mb-6 space-y-2">
        <p className="text-muted-foreground">
          Deposite suas moedas e receba juros todo dia. Seu dinheiro continua sendo seu — resgate quando quiser.
        </p>
        <p className="text-xs text-muted-foreground/70">
          Os rendimentos variam conforme a demanda do mercado. Em períodos de alta, os juros tendem a subir significativamente.
        </p>
      </div>

      {/* Active Positions */}
      {positions.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">Seus depósitos ativos</h3>
          {positions.map(pos => {
            const reserve = reserves.find(r => r.token === pos.token);
            const tokenInfo = KAMINO_TOKENS[pos.token];
            const priceUsd = prices[pos.token] || 1;
            const brl = usdBrlRate || 5.5;
            const valueBrl = pos.totalDeposited * priceUsd * brl;

            return (
              <Card key={pos.token} className="border-primary/30">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-lg font-bold">
                        {tokenInfo?.icon || '?'}
                      </div>
                      <div>
                        <p className="font-semibold">{tokenInfo?.label || pos.token}</p>
                        <p className="text-sm text-muted-foreground">
                          Depositado: {pos.totalDeposited.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} {pos.token}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          ≈ {formatBrl(valueBrl)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right space-y-1">
                      <p className="text-sm text-green-500 font-medium">
                        {reserve?.supplyApy ? `${reserve.supplyApy.toFixed(1)}% estimado ao ano` : 'Rendimento variável'}
                      </p>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => { setDepositModal(pos.token); setDepositAmount(''); }}>
                          Depositar mais
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => { setWithdrawModal(pos.token); setWithdrawAmount(''); }}>
                          Resgatar
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Available Assets */}
      <div className="space-y-3">
        <h3 className="text-lg font-semibold">Ativos disponíveis</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {LENDING_TOKENS.map(token => {
            const reserve = reserves.find(r => r.token === token);
            const tokenInfo = KAMINO_TOKENS[token];
            const apy = reserve?.supplyApy || 0;

            return (
              <Card key={token} className="hover:border-primary/50 transition-colors">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-lg font-bold">
                        {tokenInfo.icon}
                      </div>
                      <div>
                        <p className="font-semibold">{tokenInfo.label}</p>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger className="flex items-center gap-1">
                              <p className="text-sm text-green-500">
                                {apy > 0 ? `~${apy.toFixed(1)}% estimado ao ano` : 'Rendimento variável'}
                              </p>
                              <Info className="h-3 w-3 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="text-xs max-w-[200px]">
                                O rendimento varia conforme as condições do mercado e demanda por empréstimos.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </div>
                    <Button onClick={() => { setDepositModal(token); setDepositAmount(''); }}>
                      Emprestar
                    </Button>
                  </div>
                  {/* Conditional notes per token */}
                  {(token === 'USDC' || token === 'USDT') && apy < 3 && (
                    <p className="text-xs text-yellow-500 mt-2">
                      Rendimento atual baixo — mercado com pouca demanda. Considere outras opções na área Renda Real.
                    </p>
                  )}
                  {(token === 'BTC' || token === 'ETH') && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Rendimento baixo mas seu ativo continua com potencial de valorização.
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground text-center mt-2">
          Rendimentos baseados nas condições atuais do mercado. Valores podem variar.
        </p>
      </div>

      {/* Deposit Modal */}
      <Dialog open={!!depositModal} onOpenChange={(open) => { if (!open) setDepositModal(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Emprestar {KAMINO_TOKENS[depositModal || '']?.label || depositModal}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">
                Quanto deseja depositar ({depositModal})?
              </label>
              <Input
                type="number"
                placeholder="0.00"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                min="0"
                step="any"
              />
            </div>

            {simulation && (
              <div className="bg-green-500/10 rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                  <span className="font-medium text-sm">Ganho estimado</span>
                </div>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Em 1 mês:</span>
                    <span className="text-green-500 font-medium">+{formatBrl(simulation.month1)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Em 6 meses:</span>
                    <span className="text-green-500 font-medium">+{formatBrl(simulation.month6)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Em 1 ano:</span>
                    <span className="text-green-500 font-medium">+{formatBrl(simulation.year1)}</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Simulação baseada no rendimento estimado. Valores podem variar conforme condições do mercado.
                </p>
              </div>
            )}

            <Button
              className="w-full"
              onClick={handleDeposit}
              disabled={isDepositing || !depositAmount}
            >
              {isDepositing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Depositando...
                </>
              ) : (
                'Confirmar'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Withdraw Modal */}
      <Dialog open={!!withdrawModal} onOpenChange={(open) => { if (!open) setWithdrawModal(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Resgatar {KAMINO_TOKENS[withdrawModal || '']?.label || withdrawModal}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1 block">
                Quanto deseja resgatar ({withdrawModal})?
              </label>
              <Input
                type="number"
                placeholder="0.00"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                min="0"
                step="any"
              />
              {/* Whaile Fee Info */}
              {(() => {
                const wAmount = parseFloat(withdrawAmount) || 0;
                const pos = positions.find(p => p.token === withdrawModal);
                if (pos && wAmount > 0) {
                  const proportionalInvestment = pos.totalDeposited * (wAmount / pos.totalDeposited);
                  const yieldEarned = Math.max(0, wAmount - proportionalInvestment);
                  const fee = calculateYieldFee(yieldEarned);
                  if (fee > 0) {
                    return (
                      <div className="flex items-center justify-between text-xs border-t border-border/50 pt-2">
                        <span className="text-muted-foreground flex items-center gap-1">
                          Taxa Whaile (5% sobre juros)
                          <TooltipProvider><Tooltip><TooltipTrigger><Info className="h-3 w-3" /></TooltipTrigger>
                            <TooltipContent><p className="text-xs max-w-[200px]">Essa taxa mantém a plataforma funcionando e financia novas funcionalidades</p></TooltipContent>
                          </Tooltip></TooltipProvider>
                        </span>
                        <span className="font-medium">
                          {fee.toLocaleString('pt-BR', { minimumFractionDigits: 4 })} {withdrawModal}
                          {usdBrlRate && <span className="text-muted-foreground ml-1">(≈ R$ {(fee * (prices[withdrawModal!] || 1) * usdBrlRate).toFixed(2)})</span>}
                        </span>
                      </div>
                    );
                  }
                }
                return null;
              })()}
            </div>
            <Button
              className="w-full"
              onClick={handleWithdraw}
              disabled={isWithdrawing || !withdrawAmount}
            >
              {isWithdrawing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Resgatando...
                </>
              ) : (
                'Confirmar Resgate'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
