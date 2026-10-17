import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/responsive-dialog';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerFooter } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Loader2, CreditCard, Copy, Check, ExternalLink, Info, Wallet } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useFundWallet } from '@privy-io/react-auth/solana';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { toast } from 'sonner';
import { useUsdBrlRate } from '@/hooks/useUsdBrlRate';
import { PixBridgePanel } from './PixBridgePanel';

const SOL_MINT = 'So11111111111111111111111111111111111111112';
const fmtBrl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
const MIN_BRL = 20;

interface AddFundsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultToken?: 'SOL' | 'USDC';
}

const TOKENS: { value: 'SOL' | 'USDC'; asset: 'native-currency' | 'USDC'; label: string; sub: string }[] = [
  { value: 'SOL', asset: 'native-currency', label: 'SOL', sub: 'Solana nativo' },
  { value: 'USDC', asset: 'USDC', label: 'USDC', sub: 'Stablecoin USD' },
];

const AMOUNT_PRESETS = [50, 100, 250, 500]; // em reais

export const AddFundsModal: React.FC<AddFundsModalProps> = ({ open, onOpenChange, defaultToken = 'SOL' }) => {
  const { walletAddress } = useUnifiedWallet();
  const { fundWallet } = useFundWallet();
  const isMobile = useIsMobile();
  const [token, setToken] = useState<'SOL' | 'USDC'>(defaultToken);
  const [amount, setAmount] = useState<number>(100);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [custom, setCustom] = useState('');
  const [solUsd, setSolUsd] = useState<number | null>(null);
  const { rate } = useUsdBrlRate();
  const [method, setMethod] = useState<'pix' | 'card'>('pix');

  React.useEffect(() => {
    if (!open) return;
    let alive = true;
    fetch(`https://lite-api.jup.ag/price/v3?ids=${SOL_MINT}`)
      .then((r) => r.json())
      .then((j) => { const p = Number(j?.[SOL_MINT]?.usdPrice); if (alive && p > 0) setSolUsd(p); })
      .catch(() => {});
    return () => { alive = false; };
  }, [open]);

  const brlAmount = custom ? Number(custom.replace(/\./g, '').replace(',', '.')) || 0 : amount;
  const usdAmount = rate && rate > 0 ? brlAmount / rate : 0;
  const tokenAmount = token === 'USDC' ? usdAmount : solUsd ? usdAmount / solUsd : 0;
  const amountValid = brlAmount >= MIN_BRL && tokenAmount > 0;

  const selectedToken = TOKENS.find((t) => t.value === token) ?? TOKENS[0];

  const copyAddress = async () => {
    if (!walletAddress) return;
    try {
      await navigator.clipboard.writeText(walletAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Não foi possível copiar o endereço. Tente novamente.');
    }
  };

  const handleFund = async () => {
    if (!walletAddress) {
      toast.error('Endereço da carteira indisponível');
      return;
    }
    if (!amountValid) {
      toast.error(`Informe um valor a partir de ${fmtBrl(MIN_BRL)}`);
      return;
    }
    try {
      setLoading(true);
      await fundWallet({
        address: walletAddress,
        options: {
          amount: tokenAmount.toFixed(token === 'USDC' ? 2 : 6),
          asset: selectedToken.asset,
          defaultFundingMethod: 'card',
          card: { preferredProvider: 'moonpay' },
          currencyCode: 'BRL',
          fiatCurrency: 'BRL',
        } as any,
      });
      onOpenChange(false);
    } catch (err: any) {
      console.error('[AddFundsModal] Privy fundWallet error', err);
      toast.error(err?.message || 'Não foi possível abrir o onramp');
    } finally {
      setLoading(false);
    }
  };

  const title = (
    <span className="flex items-center gap-2">
      <CreditCard className="h-5 w-5 text-primary" />
      Adicionar fundos
    </span>
  );

  const description = method === 'pix'
    ? 'Pague com Pix e receba USDC direto na sua carteira.'
    : 'Compre SOL ou USDC em reais via MoonPay. Os fundos vão direto para a sua carteira.';

  const methodTabs = (
    <div className="mx-4 sm:mx-0 mb-3 grid grid-cols-2 gap-1 rounded-lg bg-muted/40 p-1" role="tablist" aria-label="Outras formas de adicionar fundos">
      {(['pix', 'card'] as const).map((m) => (
        <Button key={m} variant="ghost" role="tab" aria-selected={method === m} onClick={() => setMethod(m)}
          className={`h-auto min-h-12 whitespace-normal rounded-md px-2 py-2 text-xs font-medium transition-colors ${method === m ? 'bg-background text-foreground' : 'text-muted-foreground'}`}>
          {m === 'pix' ? <span>Pix <span className="block text-[10px] text-muted-foreground">(Em breve / Beta)</span></span> : 'Cartão (MoonPay)'}
        </Button>
      ))}
    </div>
  );

  const cardContent = (
    <div className="space-y-3 px-4 sm:px-0">
      <div>
        <label className="text-xs text-muted-foreground mb-1.5 block">Token a receber</label>
        <div className="grid grid-cols-2 gap-2">
          {TOKENS.map((t) => (
            <button
              key={t.value}
              onClick={() => setToken(t.value)}
              className={`px-2 py-2 rounded-md border text-xs transition-colors ${
                token === t.value ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted/50'
              }`}
            >
              <div className="font-semibold">{t.label}</div>
              <div className="text-[10px] text-muted-foreground">{t.sub}</div>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-xs text-muted-foreground mb-1.5 block">Valor em reais</label>
        <div className="grid grid-cols-4 gap-2">
          {AMOUNT_PRESETS.map((v) => (
            <button
              key={v}
              onClick={() => { setAmount(v); setCustom(''); }}
              className={`px-2 py-2 rounded-md border text-xs whitespace-nowrap tabular-nums transition-colors ${
                !custom && amount === v ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted/50'
              }`}
            >
              R$ {v}
            </button>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 focus-within:border-primary">
          <span className="text-xs text-muted-foreground">R$</span>
          <input
            inputMode="decimal"
            placeholder="Outro valor"
            value={custom}
            onChange={(e) => setCustom(e.target.value.replace(/[^0-9.,]/g, ''))}
            className="w-full bg-transparent py-2 text-base sm:text-xs tabular-nums outline-none placeholder:text-muted-foreground"
          />
        </div>
        <p className="text-[10px] text-muted-foreground mt-1.5 tabular-nums">
          {tokenAmount > 0
            ? `Você recebe aproximadamente ${tokenAmount.toLocaleString('pt-BR', { maximumFractionDigits: token === 'USDC' ? 2 : 4 })} ${token}. O valor final é confirmado na MoonPay.`
            : 'Carregando cotação...'}
          {brlAmount > 0 && brlAmount < MIN_BRL ? ` Valor mínimo: ${fmtBrl(MIN_BRL)}.` : ''}
        </p>
      </div>

      <p className="rounded-md bg-muted/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
        Pagando com Pix, o CPF informado na MoonPay precisa ser o mesmo do titular da conta bancária.
      </p>

      <div>
        <label className="text-xs text-muted-foreground mb-1.5 block">Carteira de destino</label>
        <button
          onClick={copyAddress}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-border bg-muted/30 text-xs font-mono hover:bg-muted/50 transition-colors"
        >
          <span className="truncate">{walletAddress}</span>
          {copied ? <Check className="h-3.5 w-3.5 text-success shrink-0" /> : <Copy className="h-3.5 w-3.5 shrink-0" />}
        </button>
      </div>
    </div>
  );

  const content = (
    <>
      <div className="mx-4 space-y-5 pb-5 sm:mx-0">
        <div role="note" className="flex items-start gap-2 rounded-md bg-muted/40 p-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="text-xs leading-relaxed text-muted-foreground">Pix em fase final de homologação. No momento, a forma mais rápida e recomendada é depositar SOL ou USDC diretamente no endereço da sua carteira Solana abaixo.</p>
        </div>
        <section aria-label="Depósito Cripto direto" className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold"><Wallet className="h-4 w-4 text-primary" />Depósito Cripto direto</h3>
          <p className="text-xs text-muted-foreground">Receba SOL, USDC e USDT na rede Solana. Envie apenas pela rede Solana.</p>
          {walletAddress ? (
            <div className="mx-auto w-fit rounded-md bg-foreground p-4">
              <QRCodeSVG value={walletAddress} size={176} level="M" bgColor="hsl(var(--foreground))" fgColor="hsl(var(--background-deep))" title="QR Code da sua carteira Solana" />
            </div>
          ) : <p className="py-4 text-center text-xs text-muted-foreground">Conecte sua carteira para ver o endereço e o QR Code.</p>}
          <div className="flex min-w-0 items-center gap-2 rounded-md bg-muted/40 p-2">
            <span className="min-w-0 flex-1 truncate px-1 font-mono text-xs" title={walletAddress ?? undefined}>{walletAddress ?? 'Carteira não conectada'}</span>
            <Button variant="secondary" onClick={copyAddress} disabled={!walletAddress} className="min-h-12 shrink-0 gap-2 px-4" aria-label="Copiar endereço da carteira Solana">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span aria-live="polite">{copied ? 'Copiado!' : 'Copiar'}</span>
            </Button>
          </div>
        </section>
        <h3 className="border-t border-border pt-4 text-xs font-medium text-muted-foreground">Outras formas de adicionar fundos</h3>
      </div>
      {methodTabs}
      {method === 'pix' ? <PixBridgePanel walletAddress={walletAddress} mode="onramp" /> : cardContent}
    </>
  );

  const footer = method === 'pix' ? null : (
    <div className="flex flex-col sm:flex-row gap-2 w-full">
      <Button variant="outline" onClick={() => onOpenChange(false)} className="sm:flex-1">
        Cancelar
      </Button>
      <Button
        onClick={handleFund}
        disabled={loading || !walletAddress || !amountValid}
        className="sm:flex-1 gap-2 bg-primary"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Abrindo...
          </>
        ) : (
          <>
            <ExternalLink className="h-4 w-4" />
            Continuar
          </>
        )}
      </Button>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="[&>div:last-child]:max-h-[calc(90dvh-2.5rem)] [&>div:last-child]:overscroll-contain [&>div:last-child]:pb-4">
          <DrawerHeader className="text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription className="text-xs">{description}</DrawerDescription>
          </DrawerHeader>
          <div className="py-2">
            {content}
          </div>
          {footer && <DrawerFooter>{footer}</DrawerFooter>}
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="text-xs">{description}</DialogDescription>
        </DialogHeader>
        {content}
        {footer && <DialogFooter className="mt-4">{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
};
