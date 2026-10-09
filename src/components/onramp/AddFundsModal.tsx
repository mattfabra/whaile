import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/responsive-dialog';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerFooter } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { Loader2, CreditCard, Copy, Check, ExternalLink } from 'lucide-react';
import { useFundWallet } from '@privy-io/react-auth/solana';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { toast } from 'sonner';

interface AddFundsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultToken?: 'SOL' | 'USDC';
}

const TOKENS: { value: 'SOL' | 'USDC'; asset: 'native-currency' | 'USDC'; label: string; sub: string }[] = [
  { value: 'SOL', asset: 'native-currency', label: 'SOL', sub: 'Solana nativo' },
  { value: 'USDC', asset: 'USDC', label: 'USDC', sub: 'Stablecoin USD' },
];

const AMOUNT_PRESETS = [50, 100, 250, 500];

export const AddFundsModal: React.FC<AddFundsModalProps> = ({ open, onOpenChange, defaultToken = 'SOL' }) => {
  const { walletAddress } = useUnifiedWallet();
  const { fundWallet } = useFundWallet();
  const isMobile = useIsMobile();
  const [token, setToken] = useState<'SOL' | 'USDC'>(defaultToken);
  const [amount, setAmount] = useState<number>(100);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const selectedToken = TOKENS.find((t) => t.value === token)!;

  const copyAddress = async () => {
    if (!walletAddress) return;
    await navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFund = async () => {
    if (!walletAddress) {
      toast.error('Endereço da carteira indisponível');
      return;
    }
    try {
      setLoading(true);
      await fundWallet({
        address: walletAddress,
        options: {
          amount: String(amount),
          asset: selectedToken.asset,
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

  const description = "Compre SOL ou USDC via Privy. Os métodos de pagamento disponíveis são apresentados na compra, e os fundos vão direto para a sua carteira.";

  const content = (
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
        <label className="text-xs text-muted-foreground mb-1.5 block">Valor sugerido (USD)</label>
        <div className="grid grid-cols-4 gap-2">
          {AMOUNT_PRESETS.map((v) => (
            <button
              key={v}
              onClick={() => setAmount(v)}
              className={`px-2 py-2 rounded-md border text-xs transition-colors ${
                amount === v ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:bg-muted/50'
              }`}
            >
              ${v}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-muted-foreground mt-1.5">
          Você poderá ajustar o valor final e escolher o método de pagamento na tela do Privy.
        </p>
      </div>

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

  const footer = (
    <div className="flex flex-col sm:flex-row gap-2 w-full">
      <Button variant="outline" onClick={() => onOpenChange(false)} className="sm:flex-1">
        Cancelar
      </Button>
      <Button
        onClick={handleFund}
        disabled={loading || !walletAddress}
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
        <DrawerContent>
          <DrawerHeader className="text-left">
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription className="text-xs">{description}</DrawerDescription>
          </DrawerHeader>
          <div className="py-2">
            {content}
          </div>
          <DrawerFooter>
            {footer}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="text-xs">{description}</DialogDescription>
        </DialogHeader>
        {content}
        <DialogFooter className="mt-4">
          {footer}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
