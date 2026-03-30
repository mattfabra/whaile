import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, AlertTriangle, TrendingUp, ChevronDown, Info } from 'lucide-react';
import { toast } from 'sonner';
import { PublicKey } from '@solana/web3.js';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useWallets } from '@privy-io/react-auth';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { supabase } from '@/integrations/supabase/client';
import { signVersionedTransaction } from '@/services/solana/signTransaction';
import {
  KAMINO_TOKENS, COLLATERAL_TOKENS, BORROWABLE_TOKENS,
  fetchKaminoReserves, fetchTokenPrices,
  buildKaminoBorrowTx, buildKaminoRepayTx, buildKaminoCollateralDepositTx,
  sendKaminoLendingTransaction,
  type KaminoReserveInfo,
} from '@/services/solana/kaminoLendingService';
import { calculateBorrowFee, sendWhaileFeeSOL, saveFeeToDB } from '@/services/solana/whaileFeeService';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface BorrowPosition {
  id: string;
  collateral_token: string;
  collateral_amount: number;
  borrowed_token: string;
  borrowed_amount: number;
  interest_rate: number;
  created_at: string;
}

export function KaminoBorrowTab() {
  const { address, isConnected } = useUnifiedWallet();
  const { wallets } = useWallets();
  const { rate: usdBrlRate } = useUsdBrlRate();

  const [reserves, setReserves] = useState<KaminoReserveInfo[]>([]);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [positions, setPositions] = useState<BorrowPosition[]>([]);
  const [loading, setLoading] = useState(true);

  // Borrow form state
  const [showBorrowModal, setShowBorrowModal] = useState(false);
  const [collateralToken, setCollateralToken] = useState('SOL');
  const [collateralAmount, setCollateralAmount] = useState('');
  const [borrowToken, setBorrowToken] = useState('USDC');
  const [borrowAmount, setBorrowAmount] = useState('');
  const [isBorrowing, setIsBorrowing] = useState(false);

  // Repay state
  const [repayModal, setRepayModal] = useState<BorrowPosition | null>(null);
  const [repayAmount, setRepayAmount] = useState('');
  const [isRepaying, setIsRepaying] = useState(false);

  // Custom dropdown state
  const [collateralDropdownOpen, setCollateralDropdownOpen] = useState(false);
  const [borrowDropdownOpen, setBorrowDropdownOpen] = useState(false);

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

  // Fetch borrow positions
  const loadPositions = async () => {
    if (!address) { setPositions([]); return; }
    const { data } = await supabase
      .from('borrow_positions' as any)
      .select('*')
      .eq('wallet_address', address);
    setPositions((data as any[] || []) as BorrowPosition[]);
  };

  useEffect(() => { loadPositions(); }, [address]);

  // Calculate max borrowable
  const maxBorrowable = useMemo(() => {
    const amount = parseFloat(collateralAmount);
    if (isNaN(amount) || amount <= 0) return 0;
    const collateralPrice = prices[collateralToken] || 0;
    const borrowPrice = prices[borrowToken] || 1;
    const collateralValueUsd = amount * collateralPrice;
    return (collateralValueUsd * 0.5) / borrowPrice; // 50% LTV
  }, [collateralAmount, collateralToken, borrowToken, prices]);

  const borrowReserve = reserves.find(r => r.token === borrowToken);
  const borrowApy = borrowReserve?.borrowApy || 0;
  const brl = usdBrlRate || 5.5;

  const handleBorrow = async () => {
    if (!address) return;
    const cAmount = parseFloat(collateralAmount);
    const bAmount = parseFloat(borrowAmount);
    if (isNaN(cAmount) || cAmount <= 0 || isNaN(bAmount) || bAmount <= 0) {
      toast.error('Valores inválidos');
      return;
    }
    if (bAmount > maxBorrowable) {
      toast.error('Valor excede o limite permitido');
      return;
    }

    setIsBorrowing(true);
    try {
      // Best-effort fee: 0.1% on borrowed amount
      const borrowFee = calculateBorrowFee(bAmount);
      if (address && borrowFee > 0) {
        try {
          const feeResult = await sendWhaileFeeSOL(address, borrowFee * 0.001, signVersionedTransaction, wallets as any[]);
          const brlAmount = usdBrlRate ? borrowFee * (prices[borrowToken] || 1) * brl : 0;
          await saveFeeToDB(address, 'borrow', borrowFee, borrowToken, brlAmount, feeResult.txHash);
        } catch (e) {
          console.warn('[WhaileFee] Borrow fee failed, continuing:', e);
        }
      }
      toast.info('Etapa 1/2: Depositando garantia...');
      const collateralTx = await buildKaminoCollateralDepositTx(new PublicKey(address), collateralToken, cAmount);
      const signedCollateralTx = await signVersionedTransaction(collateralTx, wallets as any[]);
      const collateralResult = await sendKaminoLendingTransaction(signedCollateralTx);

      if (!collateralResult.success) {
        toast.error(collateralResult.error || 'Erro ao depositar garantia');
        return;
      }

      // Step 2: Execute borrow
      toast.info('Etapa 2/2: Executando empréstimo...');
      const borrowTx = await buildKaminoBorrowTx(new PublicKey(address), borrowToken, bAmount);
      const signedBorrowTx = await signVersionedTransaction(borrowTx, wallets as any[]);
      const borrowResult = await sendKaminoLendingTransaction(signedBorrowTx);

      if (borrowResult.success) {
        await supabase.from('borrow_positions' as any).insert({
          wallet_address: address,
          collateral_token: collateralToken,
          collateral_amount: cAmount,
          borrowed_token: borrowToken,
          borrowed_amount: bAmount,
          interest_rate: borrowApy,
        });
        toast.success('Empréstimo realizado com sucesso!');
        setShowBorrowModal(false);
        setCollateralAmount('');
        setBorrowAmount('');
        loadPositions();
        window.dispatchEvent(new CustomEvent('portfolio-updated'));
      } else {
        toast.error(borrowResult.error || 'Erro ao pegar emprestado. A garantia foi depositada.');
      }
    } catch (error: any) {
      toast.error(error.message || 'Erro ao pegar emprestado');
    } finally {
      setIsBorrowing(false);
    }
  };

  const handleRepay = async () => {
    if (!address || !repayModal) return;
    const amount = parseFloat(repayAmount);
    if (isNaN(amount) || amount <= 0) { toast.error('Valor inválido'); return; }

    setIsRepaying(true);
    try {
      const tx = await buildKaminoRepayTx(new PublicKey(address), repayModal.borrowed_token, amount);
      const signedTx = await signVersionedTransaction(tx, wallets as any[]);
      const result = await sendKaminoLendingTransaction(signedTx);

      if (result.success) {
        toast.success('Pagamento realizado com sucesso!');
        setRepayModal(null);
        setRepayAmount('');
        loadPositions();
        window.dispatchEvent(new CustomEvent('portfolio-updated'));
      } else {
        toast.error(result.error || 'Erro ao pagar');
      }
    } catch (error: any) {
      toast.error(error.message || 'Erro ao pagar');
    } finally {
      setIsRepaying(false);
    }
  };

  const formatBrl = (val: number) =>
    val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const getTokenLabel = (token: string) => KAMINO_TOKENS[token]?.label || token;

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
      <div className="text-center mb-6">
        <p className="text-muted-foreground">
          Use suas moedas como garantia e receba dinheiro sem precisar vender. Pague quando quiser.
        </p>
      </div>

      {/* Warning */}
      <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4 flex gap-3">
        <AlertTriangle className="h-5 w-5 text-yellow-500 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-yellow-200">
          Atenção: se sua garantia perder muito valor, o sistema pode usá-la automaticamente para pagar parte do empréstimo.
        </p>
      </div>

      {/* Active Borrow Positions */}
      {positions.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold">Seus empréstimos ativos</h3>
          {positions.map(pos => {
            const collateralPrice = prices[pos.collateral_token] || 0;
            const borrowedPrice = prices[pos.borrowed_token] || 1;
            const collateralBrl = pos.collateral_amount * collateralPrice * brl;
            const borrowedBrl = pos.borrowed_amount * borrowedPrice * brl;

            return (
              <Card key={pos.id} className="border-orange-500/30">
                <CardContent className="pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">
                        Empréstimo em {getTokenLabel(pos.borrowed_token)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(pos.created_at).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => { setRepayModal(pos); setRepayAmount(''); }}>
                      Pagar empréstimo
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Garantia depositada</p>
                      <p className="font-medium">
                        {pos.collateral_amount.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} {getTokenLabel(pos.collateral_token)}
                      </p>
                      <p className="text-xs text-muted-foreground">≈ {formatBrl(collateralBrl)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Valor emprestado</p>
                      <p className="font-medium">
                        {pos.borrowed_amount.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} {getTokenLabel(pos.borrowed_token)}
                      </p>
                      <p className="text-xs text-muted-foreground">≈ {formatBrl(borrowedBrl)}</p>
                    </div>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Taxa de juros</span>
                    <span className="text-orange-400">{pos.interest_rate.toFixed(1)}% estimado ao ano</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Borrow CTA */}
      <Card className="border-dashed">
        <CardContent className="py-8 text-center space-y-4">
          <h3 className="text-lg font-semibold">Pegar emprestado</h3>
          <p className="text-sm text-muted-foreground">
            Escolha uma moeda como garantia e receba USDC ou USDT sem vender seus ativos.
          </p>
          <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto">
            {COLLATERAL_TOKENS.map(token => (
              <div key={token} className="text-center p-3 rounded-lg bg-muted">
                <div className="text-2xl mb-1">{KAMINO_TOKENS[token].icon}</div>
                <p className="text-xs font-medium">{KAMINO_TOKENS[token].label}</p>
              </div>
            ))}
          </div>
          <Button onClick={() => setShowBorrowModal(true)} size="lg">
            Pegar emprestado
          </Button>
        </CardContent>
      </Card>

      {/* Borrow Modal */}
      <Dialog open={showBorrowModal} onOpenChange={setShowBorrowModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Pegar emprestado</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Collateral Selection */}
            <div className="relative">
              <label className="text-sm font-medium mb-1 block">Moeda de garantia</label>
              <button
                type="button"
                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                onClick={() => { setCollateralDropdownOpen(!collateralDropdownOpen); setBorrowDropdownOpen(false); }}
              >
                <span className="flex items-center gap-2">
                  {KAMINO_TOKENS[collateralToken]?.icon} {KAMINO_TOKENS[collateralToken]?.label}
                </span>
                <ChevronDown className="h-4 w-4 opacity-50" />
              </button>
              {collateralDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-[9998]" onClick={() => setCollateralDropdownOpen(false)} />
                  <div className="absolute top-full left-0 right-0 z-[9999] mt-1 rounded-md border bg-popover p-1 shadow-md">
                    {COLLATERAL_TOKENS.map(t => (
                      <button
                        key={t}
                        type="button"
                        className={`flex w-full items-center gap-2 rounded-sm px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground cursor-pointer ${t === collateralToken ? 'bg-accent' : ''}`}
                        onClick={() => { setCollateralToken(t); setCollateralDropdownOpen(false); }}
                      >
                        {KAMINO_TOKENS[t].icon} {KAMINO_TOKENS[t].label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">
                Quanto de garantia ({getTokenLabel(collateralToken)})?
              </label>
              <Input
                type="number"
                placeholder="0.00"
                value={collateralAmount}
                onChange={(e) => setCollateralAmount(e.target.value)}
                min="0"
                step="any"
              />
              {collateralAmount && parseFloat(collateralAmount) > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  ≈ {formatBrl(parseFloat(collateralAmount) * (prices[collateralToken] || 0) * brl)}
                </p>
              )}
            </div>

            {/* Borrow Token Selection */}
            <div className="relative">
              <label className="text-sm font-medium mb-1 block">Moeda para receber</label>
              <button
                type="button"
                className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                onClick={() => { setBorrowDropdownOpen(!borrowDropdownOpen); setCollateralDropdownOpen(false); }}
              >
                <span className="flex items-center gap-2">
                  {KAMINO_TOKENS[borrowToken]?.icon} {KAMINO_TOKENS[borrowToken]?.label}
                </span>
                <ChevronDown className="h-4 w-4 opacity-50" />
              </button>
              {borrowDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-[9998]" onClick={() => setBorrowDropdownOpen(false)} />
                  <div className="absolute top-full left-0 right-0 z-[9999] mt-1 rounded-md border bg-popover p-1 shadow-md">
                    {BORROWABLE_TOKENS.map(t => (
                      <button
                        key={t}
                        type="button"
                        className={`flex w-full items-center gap-2 rounded-sm px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground cursor-pointer ${t === borrowToken ? 'bg-accent' : ''}`}
                        onClick={() => { setBorrowToken(t); setBorrowDropdownOpen(false); }}
                      >
                        {KAMINO_TOKENS[t].icon} {KAMINO_TOKENS[t].label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">
                Quanto deseja receber ({getTokenLabel(borrowToken)})?
              </label>
              <Input
                type="number"
                placeholder="0.00"
                value={borrowAmount}
                onChange={(e) => setBorrowAmount(e.target.value)}
                min="0"
                max={maxBorrowable}
                step="any"
              />
              {maxBorrowable > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  Máximo disponível: {maxBorrowable.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} {getTokenLabel(borrowToken)}
                  {' '}(≈ {formatBrl(maxBorrowable * (prices[borrowToken] || 1) * brl)})
                </p>
              )}
            </div>

            {/* Simulation */}
            {borrowAmount && parseFloat(borrowAmount) > 0 && (
              <div className="bg-orange-500/10 rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="h-4 w-4 text-orange-400" />
                  <span className="font-medium text-sm">Custo estimado</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Taxa de juros:</span>
                  <span className="text-orange-400">{borrowApy > 0 ? `${borrowApy.toFixed(1)}%` : '~10%'} estimado ao ano</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Juros em 1 ano:</span>
                  <span className="text-orange-400">
                    ≈ {formatBrl(parseFloat(borrowAmount) * (prices[borrowToken] || 1) * ((borrowApy || 10) / 100) * brl)}
                  </span>
                </div>
              </div>
            )}

            {/* Warning */}
            <div className="bg-yellow-500/10 rounded-lg p-3 flex gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-yellow-200">
                Se sua garantia perder muito valor, o sistema pode usá-la automaticamente para pagar parte do empréstimo.
              </p>
            </div>

            {/* Whaile Fee */}
            {borrowAmount && parseFloat(borrowAmount) > 0 && (
              <div className="flex items-center justify-between text-xs border-t border-border/50 pt-2">
                <span className="text-muted-foreground flex items-center gap-1">
                  Taxa Whaile (0,1%)
                  <TooltipProvider><Tooltip><TooltipTrigger><Info className="h-3 w-3" /></TooltipTrigger>
                    <TooltipContent><p className="text-xs max-w-[200px]">Essa taxa mantém a plataforma funcionando e financia novas funcionalidades</p></TooltipContent>
                  </Tooltip></TooltipProvider>
                </span>
                <span className="font-medium">
                  {calculateBorrowFee(parseFloat(borrowAmount)).toLocaleString('pt-BR', { minimumFractionDigits: 4 })} {getTokenLabel(borrowToken)}
                  {usdBrlRate && (
                    <span className="text-muted-foreground ml-1">
                      (≈ R$ {(calculateBorrowFee(parseFloat(borrowAmount)) * (prices[borrowToken] || 1) * brl).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                    </span>
                  )}
                </span>
              </div>
            )}

            <Button
              className="w-full"
              onClick={handleBorrow}
              disabled={isBorrowing || !borrowAmount || !collateralAmount}
            >
              {isBorrowing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Processando...
                </>
              ) : (
                'Confirmar empréstimo'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Repay Modal */}
      <Dialog open={!!repayModal} onOpenChange={(open) => { if (!open) setRepayModal(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pagar empréstimo</DialogTitle>
          </DialogHeader>
          {repayModal && (
            <div className="space-y-4">
              <div className="bg-muted rounded-lg p-3 text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Valor emprestado:</span>
                  <span>{repayModal.borrowed_amount.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} {getTokenLabel(repayModal.borrowed_token)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Garantia:</span>
                  <span>{repayModal.collateral_amount.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} {getTokenLabel(repayModal.collateral_token)}</span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">
                  Quanto deseja pagar ({getTokenLabel(repayModal.borrowed_token)})?
                </label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={repayAmount}
                  onChange={(e) => setRepayAmount(e.target.value)}
                  min="0"
                  step="any"
                />
              </div>

              <Button
                className="w-full"
                onClick={handleRepay}
                disabled={isRepaying || !repayAmount}
              >
                {isRepaying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Pagando...
                  </>
                ) : (
                  'Confirmar pagamento'
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
