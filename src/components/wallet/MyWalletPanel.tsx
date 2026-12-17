import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Copy, ExternalLink, Loader2, Coins, Send, QrCode, History, LogOut, AlertTriangle, CheckCircle2, ChevronDown, Building2 } from 'lucide-react';
import { GlassBackButton } from '@/components/ui/glass-back-button';
import { displayAssetName, displayAssetTicker } from '@/lib/assetDisplay';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { QRCodeSVG } from 'qrcode.react';
import { sendSolTransfer, sendSplTransfer, isValidSolanaAddress } from '@/services/solana/solanaTransferService';
import { resolveToken } from '@/services/solana/jupiterTokenCache';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { useSolUsdPrice } from '@/hooks/positions/useSolUsdPrice';
import { AddFundsButton } from '@/components/onramp/AddFundsButton';
import { WithdrawFundsButton } from '@/components/offramp/WithdrawFundsButton';

import { useSolanaSign } from '@/hooks/useSolanaSign';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { useRwaTokenPrices } from '@/hooks/rwa/useRwaTokenPrices';
import { getWhaileTokenRole } from '@/config/whaileTokenRoles';
import { CryptoLogo } from '@/components/common/CryptoLogo';
import { walletDisplayPrice } from '@/services/solana/walletDisplayPrice';
import { ExchangeAccountsDialog } from '@/components/exchanges/ExchangeAccountsDialog';
import { EXCHANGE_ACCOUNTS_ENABLED } from '@/config/featureFlags';
import { WalletAssetDetailSheet, type WalletAssetDetail } from '@/components/wallet/WalletAssetDetailSheet';
import { useLanguage } from '@/contexts/LanguageContext';
const TokenLogo: React.FC<{ symbol: string; mint?: string; logoURI?: string }> = ({ symbol, mint, logoURI }) => <CryptoLogo symbol={symbol} mint={mint} logoURI={logoURI} size="lg" />;




interface MyWalletPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface PendingTransferRequest {
  to?: string;
  amount?: number | string;
  token?: string;
  mint?: string | null;
  autoReview?: boolean;
  nonce: number;
}

type PanelView = 'main' | 'send' | 'review';

interface MyWalletContentProps {
  variant?: 'panel' | 'page';
  resetSignal?: number;
  onRequestOpen?: () => void;
  onRequestClose?: () => void;
  pendingTransfer?: PendingTransferRequest | null;
  onSigningChange?: (signing: boolean) => void;
  onViewChange?: (view: PanelView) => void;
}

const SOL_FEE_BUFFER = 0.01;
// O usuário precisa confirmar no modal do Privy — dar tempo suficiente.
// Apenas stablecoins de verdade valem US$ 1,00. USDY, syrupUSDC e PAXG são
// tokens de investimento e têm cotação própria (ver useRwaTokenPrices).
const STABLE_SYMBOLS = new Set(['USDC', 'USDT', 'PYUSD']);

const sentAddrKey = (wallet: string) => `whaile.sentAddresses.${wallet}`;
const hasSentBefore = (wallet: string, addr: string): boolean => {
  try {
    const raw = localStorage.getItem(sentAddrKey(wallet));
    if (!raw) return false;
    const list = JSON.parse(raw) as string[];
    return Array.isArray(list) && list.includes(addr);
  } catch { return false; }
};
const recordSent = (wallet: string, addr: string) => {
  try {
    const raw = localStorage.getItem(sentAddrKey(wallet));
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    if (!list.includes(addr)) list.push(addr);
    localStorage.setItem(sentAddrKey(wallet), JSON.stringify(list.slice(-50)));
  } catch {}
};

export const MyWalletContent: React.FC<MyWalletContentProps> = ({
  variant = 'panel',
  resetSignal = 0,
  onRequestOpen,
  onRequestClose,
  pendingTransfer = null,
  onSigningChange,
  onViewChange,
}) => {
  const { walletAddress, solBalance, tokens, isLoadingBalance, isBalanceReady, refreshBalance, connectExternalWallet, logout } = useUnifiedWallet();
  const { t } = useLanguage();
  const { signLegacyTx, validateSignReady } = useSolanaSign();
  const { rate: usdBrl } = useUsdBrlRate();
  const solUsd = useSolUsdPrice();
  const { prices } = useCryptoPrices();
  const { getUsdPrice: getRwaUsdPrice, isRwaToken } = useRwaTokenPrices();

  const [view, setView] = useState<PanelView>('main');
  useEffect(() => {
    onViewChange?.(view);
  }, [view, onViewChange]);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [assetDetail, setAssetDetail] = useState<WalletAssetDetail | null>(null);

  const [sendTo, setSendTo] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [sendToken, setSendToken] = useState('SOL');
  const [isSending, setIsSending] = useState(false);

  const resetSendState = useCallback(() => {
    setView('main');
    setSendTo('');
    setSendAmount('');
    setSendToken('SOL');
  }, []);

  useEffect(() => {
    if (resetSignal > 0) resetSendState();
  }, [resetSignal, resetSendState]);

  const applyTransferRequest = useCallback((detail: any) => {
    const { to, amount, token, mint, autoReview } = detail || {};
    if (mint) setSendToken(mint);
    else if (token) {
      const upper = String(token).toUpperCase();
      if (upper === 'SOL') setSendToken('SOL');
      else {
        const match = tokens.find(t => (t.symbol || '').toUpperCase() === upper);
        if (match) setSendToken(match.mint);
      }
    }
    if (to) setSendTo(String(to));
    if (amount != null) setSendAmount(String(amount));
    setView(autoReview ? 'review' : 'send');
  }, [tokens]);

  // Pedido vindo do painel pai (o listener global vive fora do Sheet,
  // que é desmontado quando fechado).
  const appliedNonceRef = useRef<number>(0);
  useEffect(() => {
    if (!pendingTransfer || pendingTransfer.nonce === appliedNonceRef.current) return;
    appliedNonceRef.current = pendingTransfer.nonce;
    applyTransferRequest(pendingTransfer);
  }, [pendingTransfer, applyTransferRequest]);

  // Listener direto (usado na página /wallet, onde o conteúdo está sempre montado).
  useEffect(() => {
    const handler = (e: Event) => {
      onRequestOpen?.();
      applyTransferRequest((e as CustomEvent).detail || {});
    };
    window.addEventListener('alfred-open-transfer', handler as EventListener);
    return () => window.removeEventListener('alfred-open-transfer', handler as EventListener);
  }, [applyTransferRequest, onRequestOpen]);

  const copyAddress = () => {
    if (walletAddress) {
      navigator.clipboard.writeText(walletAddress);
      toast.success(t('wallet.addressCopied'));
    }
  };

  const handleConnectExternal = () => connectExternalWallet();
  const handleViewHistory = () => {
    if (walletAddress) window.open(`https://solscan.io/account/${walletAddress}`, '_blank');
  };

  const selectedTokenInfo = useMemo(() => {
    if (sendToken === 'SOL') {
      return { symbol: 'SOL', name: 'Solana', balance: solBalance, decimals: 9, mint: null as string | null, usdPrice: solUsd };
    }
    const t = tokens.find(tk => tk.mint === sendToken);
    if (!t) return null;
    const resolved = resolveToken(t.mint);
    const sym = (t.symbol || resolved.symbol || '').toUpperCase();
    const usd = STABLE_SYMBOLS.has(sym)
      ? 1
      : (getRwaUsdPrice(sym) ?? prices.find(p => p.symbol.toUpperCase() === sym)?.price ?? 0);
    return { symbol: t.symbol || resolved.symbol, name: resolved.name, balance: t.amount, decimals: t.decimals, mint: t.mint, usdPrice: usd };
  }, [sendToken, tokens, solBalance, solUsd, prices, getRwaUsdPrice]);

  const maxSendable = useMemo(() => {
    if (!selectedTokenInfo) return 0;
    if (sendToken === 'SOL') return Math.max(0, selectedTokenInfo.balance - SOL_FEE_BUFFER);
    return selectedTokenInfo.balance;
  }, [selectedTokenInfo, sendToken]);

  const amountNum = parseFloat(sendAmount) || 0;
  const amountBrl = useMemo(() => {
    if (!selectedTokenInfo?.usdPrice || !usdBrl) return null;
    return amountNum * selectedTokenInfo.usdPrice * usdBrl;
  }, [amountNum, selectedTokenInfo, usdBrl]);

  const addressValid = sendTo.length === 0 || isValidSolanaAddress(sendTo.trim());
  const addressIsSelf = walletAddress && sendTo.trim() === walletAddress;
  const isNewAddress = !!walletAddress && addressValid && sendTo.trim().length > 0 && !hasSentBefore(walletAddress, sendTo.trim());

  const canProceed =
    !!selectedTokenInfo &&
    !!sendTo &&
    isValidSolanaAddress(sendTo.trim()) &&
    !addressIsSelf &&
    amountNum > 0 &&
    amountNum <= maxSendable;

  const handleMax = () => {
    if (maxSendable > 0) setSendAmount(String(maxSendable));
  };

  const handleProceedToReview = () => {
    if (!isValidSolanaAddress(sendTo.trim())) {
      toast.error(t('wallet.invalidAddress'));
      return;
    }
    if (addressIsSelf) {
      toast.error(t('wallet.cannotSendSelf'));
      return;
    }
    if (amountNum <= 0 || amountNum > maxSendable) {
      toast.error(t('wallet.invalidAmount'));
      return;
    }
    setView('review');
  };

  const handleConfirmSend = useCallback(async () => {
    if (!walletAddress || !selectedTokenInfo) return;

    // Guard: ensure Privy signing pipeline is ready BEFORE starting the transfer
    const readiness = validateSignReady(walletAddress);
    if (readiness.ok !== true) {
      toast.error(readiness.reason);
      return;
    }

    setIsSending(true);
    // Libera o foco/pointer-events do Sheet (Radix modal) para que o modal
    // do Privy possa aparecer e ser clicado por cima do painel.
    onSigningChange?.(true);
    try { (document.activeElement as HTMLElement | null)?.blur?.(); } catch {}
    await new Promise((r) => setTimeout(r, 60));

    try {
      // Sem Promise.race que descarta a signature: confirmação pendente
      // já devolve pending+signature no serviço de transferência.
      const result = sendToken === 'SOL'
        ? await sendSolTransfer(walletAddress, sendTo.trim(), amountNum, signLegacyTx)
        : await sendSplTransfer(walletAddress, sendTo.trim(), sendToken, amountNum, signLegacyTx);

      if (result.success) {
        recordSent(walletAddress, sendTo.trim());
        toast.success(
          t('wallet.sendSuccess')
            .replace('{amount}', String(amountNum))
            .replace('{symbol}', selectedTokenInfo.symbol),
          {
          description: `Tx: ${result.signature?.slice(0, 16)}...`,
          action: {
            label: t('tx.viewSolscan'),
            onClick: () => window.open(`https://solscan.io/tx/${result.signature}`, '_blank'),
          },
        });
        window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'mywallet-transfer' } }));
        resetSendState();
        refreshBalance();
      } else if (result.pending && result.signature) {
        toast.message(t('wallet.sendPending'), {
          description: t('wallet.sendPendingDesc'),
          action: {
            label: t('tx.viewSolscan'),
            onClick: () => window.open(`https://solscan.io/tx/${result.signature}`, '_blank'),
          },
        });
        resetSendState();
        refreshBalance();
      } else {
        toast.error(result.error || t('wallet.sendError'));
      }
    } catch (err: any) {
      toast.error(err?.message || t('tx.genericError'));
    } finally {
      setIsSending(false);
      onSigningChange?.(false);
    }
  }, [walletAddress, selectedTokenInfo, sendToken, sendTo, amountNum, signLegacyTx, validateSignReady, refreshBalance, resetSendState, onSigningChange, t]);

  const tokensWithBalance = tokens.filter(t => t.amount > 0);
  const topSpacing = variant === 'page' ? 'space-y-6' : 'mt-6 space-y-6';

  return (
    <>
      {view === 'review' && (
        <div className={variant === 'page' ? 'flex items-center gap-3' : 'mt-6 flex items-center gap-3'}>
          <GlassBackButton onClick={() => setView('send')} />
          <div>
            <h2 className="text-lg font-semibold text-foreground">{t("wallet.reviewSend")}</h2>
            <p className="text-xs text-muted-foreground">{t("wallet.reviewSendHint")}</p>
          </div>
        </div>
      )}
      {view === 'send' && (
        <div className={variant === 'page' ? 'flex items-center gap-3' : 'mt-6 flex items-center gap-3'}>
          <GlassBackButton onClick={() => setView('main')} label={t("common.back")} />
          <div className="min-w-0 space-y-0.5">
            <h2 className="text-lg font-semibold text-foreground">{t("common.send")}</h2>
            <p className="text-xs text-muted-foreground">{t("wallet.sendHint")}</p>
          </div>
        </div>
      )}

      {view === 'main' && (
        <div className={topSpacing}>
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground font-medium">{t("wallet.solanaAddress")}</label>
            <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 border border-border">
              <code className="text-xs flex-1 min-w-0 truncate text-foreground" title={walletAddress || undefined}>
                {walletAddress || <span className="text-muted-foreground italic">{t("wallet.loadingAddress")}</span>}
              </code>
              {walletAddress && (
                <Button variant="ghost" size="icon" onClick={copyAddress} className="shrink-0 h-8 w-8">
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-muted-foreground font-medium">{t("common.balance")}</label>
              {(isLoadingBalance || !isBalanceReady) && <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />}
            </div>
            <div className="p-4 rounded-lg bg-muted/50 border border-border">
              {!isBalanceReady ? (
                <div className="space-y-2" aria-label={t("wallet.loadingBalanceAria")}>
                  <div className="h-5 w-28 rounded bg-muted animate-pulse" />
                  <div className="h-4 w-20 rounded bg-muted animate-pulse" />
                </div>
              ) : (
              <button
                type="button"
                className="flex w-full items-center justify-between gap-3 text-left min-h-[44px] rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  const usdValue = solUsd != null && solUsd > 0 ? solBalance * solUsd : null;
                  const change = prices.find((p) => p.symbol.toUpperCase() === 'SOL')?.change24h;
                  setAssetDetail({
                    id: 'native:SOL',
                    symbol: 'SOL',
                    name: 'Solana',
                    amount: solBalance,
                    usdValue,
                    brlValue: usdValue != null && usdBrl ? usdValue * usdBrl : null,
                    change24hPct: typeof change === 'number' && Number.isFinite(change) ? change : null,
                  });
                }}
              >
                <div className="flex items-center gap-3">
                  <TokenLogo symbol="SOL" />
                  <div>
                    <p className="font-semibold text-foreground">{solBalance.toFixed(4)} SOL</p>
                    <p className="text-xs text-muted-foreground">Solana</p>
                  </div>
                </div>
                {solUsd !== null && solUsd > 0 && usdBrl && (
                  <div className="text-right">
                    <p className="text-sm font-semibold text-foreground">
                      R$ {(solBalance * solUsd * usdBrl).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      ${(solBalance * solUsd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                )}
              </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground font-medium">{t("wallet.tokens")}</label>
            {!isBalanceReady ? (
              <div className="space-y-2">
                <div className="h-14 rounded-lg bg-muted animate-pulse" />
                <div className="h-14 rounded-lg bg-muted animate-pulse" />
              </div>
            ) : tokensWithBalance.length === 0 ? (
              <div className="p-4 rounded-lg bg-muted/50 border border-border text-center">
                <Coins className="h-5 w-5 mx-auto text-muted-foreground mb-1" />
                <p className="text-xs text-muted-foreground">{t("wallet.noTokens")}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {tokensWithBalance.map((token, i) => {
                  const resolved = resolveToken(token.mint);
                  const rawSymbol = token.symbol || resolved.symbol;
                  const displaySymbol = displayAssetTicker(rawSymbol) || rawSymbol;
                  const displayName = displayAssetName(
                    rawSymbol,
                    resolved.name !== 'Unknown Token' ? resolved.name : null,
                  );
                  const sym = (rawSymbol || '').toUpperCase();
                  const isStable = STABLE_SYMBOLS.has(sym);
                  const rwaPrice = getRwaUsdPrice(sym);
                  const usdPrice = isStable
                    ? 1
                    : walletDisplayPrice(token.mint, sym, prices, rwaPrice);
                  // Token de investimento sem cotação carregada: não mostrar
                  // valor errado (ex.: tratar USDY como US$ 1,00).
                  const pricePending = isRwaToken(sym) && rwaPrice === null && !usdPrice;
                  const brlValue = usdBrl && usdPrice ? token.amount * usdPrice * usdBrl : null;
                  const usdValue = usdPrice ? token.amount * usdPrice : null;
                  const change24h = prices.find(
                    (p) => (p.mint && p.mint === token.mint) || (!p.mint && p.symbol.toUpperCase() === sym),
                  )?.change24h;
                  return (
                    <button
                      type="button"
                      key={token.mint || i}
                      className="flex w-full items-center justify-between gap-3 p-3 rounded-lg bg-muted/50 border border-border text-left min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => setAssetDetail({
                        id: token.mint,
                        symbol: displaySymbol,
                        name: displayName,
                        mint: token.mint,
                        logoURI: resolved.logoURI,
                        amount: token.amount,
                        usdValue: usdValue != null && usdPrice && usdPrice > 0 ? usdValue : null,
                        brlValue: brlValue != null && usdPrice && usdPrice > 0 ? brlValue : null,
                        change24hPct: typeof change24h === 'number' && Number.isFinite(change24h) ? change24h : null,
                      })}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <TokenLogo symbol={displaySymbol} mint={token.mint} logoURI={resolved.logoURI} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{displayName}</p>
                          <p className="text-xs text-muted-foreground truncate">{displaySymbol}</p>
                          {getWhaileTokenRole(rawSymbol) && (
                            <p className="mt-0.5 text-[11px] text-muted-foreground">{getWhaileTokenRole(rawSymbol)}</p>
                          )}
                        </div>
                      </div>


                      <div className="text-right">
                        <p className="text-sm font-medium text-foreground">
                          {token.amount >= 1
                            ? token.amount.toLocaleString('en-US', { maximumFractionDigits: 4 })
                            : token.amount.toLocaleString('en-US', { maximumFractionDigits: 9, minimumFractionDigits: 0 })}
                        </p>
                         {pricePending ? (
                          <div className="h-3 w-24 mt-1 ml-auto rounded bg-muted animate-pulse" />
                        ) : usdValue !== null && usdPrice && usdPrice > 0 ? (
                          <p className="text-[11px] text-muted-foreground">
                            ${usdValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            {brlValue !== null && (
                              <span> · ≈ R$ {brlValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            )}
                          </p>
                        ) : <p className="text-[11px] text-muted-foreground">{t("wallet.quoteUnavailable")}</p>}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <AddFundsButton
              size="default"
              label={t("funds.add")}
              className="w-full gap-2 bg-primary text-primary-foreground font-semibold shadow-lg hover:opacity-90 transition-opacity"
            />
            <WithdrawFundsButton size="default" label={t("wallet.withdrawBrl")} className="w-full gap-2" />
          </div>


          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline" className="flex-col gap-1 h-auto py-3" onClick={() => setView('send')}>
              <Send className="h-4 w-4" />
              <span className="text-[10px]">{t("common.send")}</span>
            </Button>
            <Button variant="outline" className="flex-col gap-1 h-auto py-3" onClick={() => setReceiveOpen(true)}>
              <QrCode className="h-4 w-4" />
              <span className="text-[10px]">{t("common.receive")}</span>
            </Button>
            <Button variant="outline" className="flex-col gap-1 h-auto py-3" onClick={handleViewHistory}>
              <History className="h-4 w-4" />
              <span className="text-[10px]">{t("wallet.history")}</span>
            </Button>
          </div>

          <div className="space-y-2 pt-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button variant="outline" className="h-auto min-h-10 w-full gap-2 whitespace-normal" onClick={handleConnectExternal}>
              <ExternalLink className="h-4 w-4" />
              {t("nav.externalWallet")}
            </Button>
            {EXCHANGE_ACCOUNTS_ENABLED ? (
             <Button variant="outline" className="h-auto min-h-10 w-full gap-2 whitespace-normal" onClick={() => setExchangeOpen(true)}>
              <Building2 className="h-4 w-4 shrink-0" />
              {t("wallet.connectExchange")}
            </Button>
            ) : null}
            </div>
            <Button variant="outline" className="w-full gap-2 text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => setLogoutConfirmOpen(true)}>
              <LogOut className="h-4 w-4" />
              {t("nav.logout")}
            </Button>
          </div>
        </div>
      )}

      {view === 'send' && (
        <div className={variant === 'page' ? 'space-y-4' : 'mt-6 space-y-4'}>
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground font-medium">{t("wallet.token")}</label>
            <div className="relative">
              <select
                value={sendToken}
                onChange={(e) => { setSendToken(e.target.value); setSendAmount(''); }}
                aria-label={t("wallet.tokenForSendAria")}
                className="flex h-10 w-full appearance-none items-center rounded-md border border-input bg-background px-3 py-2 pr-9 text-sm text-foreground ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="SOL">{t("wallet.availableOption").replace("{symbol}", "SOL").replace("{amount}", solBalance.toFixed(4))}</option>
                {tokensWithBalance.map((token, i) => {
                  const resolved = resolveToken(token.mint);
                  const sym = token.symbol || resolved.symbol;
                  return (
                    <option key={i} value={token.mint}>
                      {t("wallet.availableOption")
                        .replace("{symbol}", displayAssetTicker(sym))
                        .replace("{amount}", token.amount.toLocaleString('en-US', { maximumFractionDigits: 6 }))}
                    </option>
                  );
                })}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground font-medium">{t("wallet.destAddress")}</label>
            <Input
              placeholder={t("wallet.destPlaceholder")}
              value={sendTo}
              onChange={(e) => setSendTo(e.target.value)}
              className={`font-mono text-xs ${!addressValid ? 'border-destructive' : ''}`}
            />
            {!addressValid && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" /> {t("wallet.invalidAddress")}
              </p>
            )}
            {addressIsSelf && (
              <p className="text-xs text-destructive flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" /> {t("wallet.cannotSendSelf")}
              </p>
            )}
            {addressValid && sendTo && !addressIsSelf && isNewAddress && (
              <p className="text-xs text-warning flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" /> {t("wallet.firstSendWarn")}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs text-muted-foreground font-medium">{t("common.value")}</label>
              <button type="button" onClick={handleMax} className="text-xs text-primary hover:underline">
                {t("wallet.maxPrefix")} {maxSendable.toLocaleString('en-US', { maximumFractionDigits: 6 })}
              </button>
            </div>
            <Input
              type="number"
              placeholder="0.00"
              value={sendAmount}
              onChange={(e) => setSendAmount(e.target.value)}
              min="0"
              step="any"
            />
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                {t("wallet.availablePrefix")} {selectedTokenInfo?.balance.toLocaleString('en-US', { maximumFractionDigits: 6 }) ?? '0'} {displayAssetTicker(selectedTokenInfo?.symbol)}
              </span>
              {amountBrl != null && amountBrl > 0 && (
                <span className="text-muted-foreground">≈ R$ {amountBrl.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              )}
            </div>
            {sendToken === 'SOL' && (
              <p className="text-[11px] text-muted-foreground">{t("wallet.feeReserve")}</p>
            )}
            {amountNum > maxSendable && amountNum > 0 && (
              <p className="text-xs text-destructive">{t("common.insufficientBalance")}.</p>
            )}
          </div>

          <Button className="w-full gap-2 mt-4" onClick={handleProceedToReview} disabled={!canProceed}>
            <Send className="h-4 w-4" />
            {t("wallet.reviewSend")}
          </Button>
        </div>
      )}

      {view === 'review' && selectedTokenInfo && (
        <div className={variant === 'page' ? 'space-y-4' : 'mt-6 space-y-4'}>
          <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("wallet.youAreSending")}</p>
              <p className="text-2xl font-bold text-foreground">
                {amountNum.toLocaleString('en-US', { maximumFractionDigits: 9 })} {displayAssetTicker(selectedTokenInfo.symbol)}
              </p>
              {amountBrl != null && amountBrl > 0 && (
                <p className="text-sm text-muted-foreground">≈ R$ {amountBrl.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              )}
            </div>

            <div className="border-t border-border pt-3">
              <p className="text-xs text-muted-foreground mb-1">{t("wallet.toAddress")}</p>
              <code className="text-xs break-all text-foreground block">{sendTo.trim()}</code>
            </div>

            <div className="border-t border-border pt-3 flex justify-between text-xs">
              <span className="text-muted-foreground">{t("wallet.estNetworkFee")}</span>
              <span className="text-foreground font-medium">~0.000005 SOL</span>
            </div>
          </div>

          {isNewAddress && (
            <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 flex gap-2">
              <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
              <div className="text-xs text-amber-200">
                <p className="font-semibold">{t("wallet.firstSendTitle")}</p>
                <p className="text-amber-200/80">{t("wallet.firstSendBody")}</p>
              </div>
            </div>
          )}

          {!isNewAddress && walletAddress && (
            <div className="rounded-lg border border-success/40 bg-success/10 p-3 flex gap-2">
              <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
              <p className="text-xs text-emerald-200">{t("wallet.sentBefore")}</p>
            </div>
          )}

          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setView('send')} disabled={isSending}>
              {t("common.back")}
            </Button>
            <Button className="flex-1 gap-2" onClick={handleConfirmSend} disabled={isSending}>
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {isSending ? t("common.loading") : t("common.confirmSign")}
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground text-center">
            {t("wallet.privyWillAsk")}
          </p>
        </div>
      )}

      <WalletAssetDetailSheet
        open={!!assetDetail}
        onOpenChange={(open) => { if (!open) setAssetDetail(null); }}
        asset={assetDetail}
        walletAddress={walletAddress}
        onAskWhaile={(question) => {
          onRequestClose?.();
          window.dispatchEvent(new CustomEvent('alfred:open', { detail: { message: question, send: false, full: true } }));
        }}
      />

      {EXCHANGE_ACCOUNTS_ENABLED ? <ExchangeAccountsDialog open={exchangeOpen} onOpenChange={setExchangeOpen} /> : null}
      <Dialog open={receiveOpen} onOpenChange={setReceiveOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("common.receive")}</DialogTitle>
            <DialogDescription>{t("wallet.receiveDesc")}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-4">
            <div className="bg-background rounded-lg p-4 border border-border">
              {walletAddress ? (
                <QRCodeSVG value={walletAddress} size={200} bgColor="#ffffff" fgColor="#000000" />
              ) : (
                <div className="w-[200px] h-[200px] flex items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>
            <div className="w-full">
              <label className="text-xs text-muted-foreground font-medium">{t("wallet.yourAddress")}</label>
              <div className="flex items-center gap-2 p-3 mt-1 rounded-lg bg-muted/50 border border-border">
                <code className="text-xs flex-1 break-all text-foreground">{walletAddress}</code>
                <Button variant="ghost" size="icon" onClick={copyAddress} className="shrink-0 h-8 w-8">
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={logoutConfirmOpen} onOpenChange={setLogoutConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("wallet.logoutTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("wallet.logoutBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={async () => { onRequestClose?.(); await logout(); }} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {t("nav.logout")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export const MyWalletPanel: React.FC<MyWalletPanelProps> = ({ open, onOpenChange }) => {
  const { t } = useLanguage();
  const [justOpenedAt, setJustOpenedAt] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [pendingTransfer, setPendingTransfer] = useState<PendingTransferRequest | null>(null);
  const [signing, setSigning] = useState(false);

  useEffect(() => {
    if (!open) {
      setResetSignal(signal => signal + 1);
      document.documentElement.classList.remove("whaile-wallet-panel-open");
    } else {
      setJustOpenedAt(Date.now());
      document.documentElement.classList.add("whaile-wallet-panel-open");
    }
    return () => document.documentElement.classList.remove("whaile-wallet-panel-open");
  }, [open]);

  // Listener global: fica fora do Sheet porque o conteúdo é desmontado
  // enquanto o painel está fechado (era por isso que o pedido do Whaile sumia).
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = ((e as CustomEvent).detail || {}) as Record<string, unknown>;
      setPendingTransfer({ ...(detail as any), nonce: Date.now() });
      onOpenChange(true);
    };
    window.addEventListener('alfred-open-transfer', handler as EventListener);
    return () => window.removeEventListener('alfred-open-transfer', handler as EventListener);
  }, [onOpenChange]);

  const guardOutside = (e: { target: EventTarget | null; preventDefault: () => void }) => {
    // Enquanto a assinatura está em andamento o painel não pode fechar
    // (o conteúdo seria desmontado e o fluxo do Privy morreria).
    if (signing) {
      e.preventDefault();
      return;
    }
    const target = e.target as Element | null;
    if (target?.closest('[data-radix-popper-content-wrapper]') || target?.closest('[role="listbox"]') || target?.closest('[role="option"]')) {
      e.preventDefault();
      return;
    }
    if (Date.now() - justOpenedAt < 350) e.preventDefault();
  };

  return (
    <Sheet open={open} onOpenChange={(next) => { if (signing && !next) return; onOpenChange(next); }} modal={!signing}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md overflow-y-auto"
        onPointerDownOutside={guardOutside}
        onInteractOutside={guardOutside}
        onFocusOutside={(e) => { if (signing) e.preventDefault(); }}
        onEscapeKeyDown={(e) => { if (signing) e.preventDefault(); }}
      >
        <SheetHeader>
          <SheetTitle className="text-lg">{t("wallet.title")}</SheetTitle>
          <SheetDescription>Gerencie sua Whaile Wallet</SheetDescription>
        </SheetHeader>
        <MyWalletContent
          variant="panel"
          resetSignal={resetSignal}
          pendingTransfer={pendingTransfer}
          onRequestOpen={() => onOpenChange(true)}
          onRequestClose={() => onOpenChange(false)}
          onSigningChange={setSigning}
        />
      </SheetContent>
    </Sheet>
  );
};