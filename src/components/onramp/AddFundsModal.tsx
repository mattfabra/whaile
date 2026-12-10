import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/responsive-dialog';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { CreditCard, Copy, Check, Info, Wallet } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { toast } from 'sonner';
import { PixBridgePanel } from './PixBridgePanel';
import { useLanguage } from '@/contexts/LanguageContext';

interface AddFundsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultToken?: 'SOL' | 'USDC';
}

export const AddFundsModal: React.FC<AddFundsModalProps> = ({ open, onOpenChange }) => {
  const { walletAddress } = useUnifiedWallet();
  const isMobile = useIsMobile();
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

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

  const title = (
    <span className="flex items-center gap-2">
      <CreditCard className="h-5 w-5 text-primary" />
      {t("funds.add")}
    </span>
  );

  const description = 'Deposite SOL ou USDC na rede Solana. Pix e cartão ainda estão sendo implementados.';

  const content = (
    <div className="mx-4 space-y-5 pb-5 sm:mx-0">
      <div role="note" className="flex items-start gap-2 rounded-md bg-muted/40 p-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          A forma disponível agora é depositar SOL ou USDC diretamente no endereço da sua carteira Solana abaixo.
        </p>
      </div>
      <section aria-label={t("funds.cryptoDirect")} className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Wallet className="h-4 w-4 text-primary" />
          {t("funds.cryptoDirect")}
        </h3>
        <p className="text-xs text-muted-foreground">Receba SOL, USDC e USDT na rede Solana. Envie apenas pela rede Solana.</p>
        {walletAddress ? (
          <div className="mx-auto w-fit rounded-md bg-foreground p-4">
            <QRCodeSVG
              value={walletAddress}
              size={176}
              level="M"
              bgColor="hsl(var(--foreground))"
              fgColor="hsl(var(--background-deep))"
              title="QR Code da sua carteira Solana"
            />
          </div>
        ) : (
          <p className="py-4 text-center text-xs text-muted-foreground">Conecte sua carteira para ver o endereço e o QR Code.</p>
        )}
        <div className="flex min-w-0 items-center gap-2 rounded-md bg-muted/40 p-2">
          <span className="min-w-0 flex-1 truncate px-1 font-mono text-xs" title={walletAddress ?? undefined}>
            {walletAddress ?? t("wallet.notConnected")}
          </span>
          <Button
            variant="secondary"
            onClick={copyAddress}
            disabled={!walletAddress}
            className="min-h-12 shrink-0 gap-2 px-4"
            aria-label={t("common.copy")}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span aria-live="polite">{copied ? t("common.copied") : t("common.copy")}</span>
          </Button>
        </div>
      </section>

      <section aria-label="Pix e cartão" className="space-y-3 border-t border-border pt-4">
        <h3 className="text-xs font-medium text-muted-foreground">Pix e cartão</h3>
        <PixBridgePanel walletAddress={walletAddress} mode="onramp" />
      </section>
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
          <div className="py-2">{content}</div>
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
      </DialogContent>
    </Dialog>
  );
};
