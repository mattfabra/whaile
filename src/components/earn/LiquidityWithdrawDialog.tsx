import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Loader2, Droplets } from 'lucide-react';
import { toast } from 'sonner';
import { LiquidityPoolKey } from '@/services/solana/meteoraLiquidity';
import { useLanguage } from "@/contexts/LanguageContext";

interface Position {
  poolKey: string;
  tokenASymbol: string;
  tokenBSymbol: string;
  currentA: number;
  currentB: number;
  earningsA: number;
  earningsB: number;
  depositedA?: number;
  depositedB?: number;
}


interface Props {
  open: boolean;
  onClose: () => void;
  position: Position | null;
  onConfirm: (poolKey: LiquidityPoolKey) => Promise<boolean>;
  solPrice: number | null;
  brlRate: number | null;
  isWalletReady?: boolean;
}

const fmt = (n: number, d = 4) => n.toLocaleString('pt-BR', { minimumFractionDigits: Math.min(2, d), maximumFractionDigits: d });

export const LiquidityWithdrawDialog: React.FC<Props> = ({
  open, onClose, position, onConfirm, solPrice, brlRate, isWalletReady = true,
}) => {
  const { t } = useLanguage();
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  if (!position) return null;

  const tokenUsd = (sym: string, amt: number) => (sym === 'SOL' ? amt * (solPrice ?? 0) : amt);
  const currentUsd = tokenUsd(position.tokenASymbol, position.currentA) + tokenUsd(position.tokenBSymbol, position.currentB);
  const feesUsd = tokenUsd(position.tokenASymbol, position.earningsA) + tokenUsd(position.tokenBSymbol, position.earningsB);
  const fmtMoney = (usd: number) =>
    brlRate ? `R$ ${fmt(usd * brlRate, 2)}` : `$ ${fmt(usd, 2)}`;
  const oneSided = position.currentA <= 0 || position.currentB <= 0;


  const handleConfirm = async () => {
    setIsWithdrawing(true);
    let timedOut = false;
    const hardTimeout = new Promise<boolean>((resolve) =>
      setTimeout(() => {
        timedOut = true;
        resolve(false);
      }, 35_000),
    );
    try {
      const ok = await Promise.race([onConfirm(position.poolKey as LiquidityPoolKey), hardTimeout]);
      if (timedOut) {
        toast.info('A transação pode ter sido concluída, verifique sua carteira em alguns segundos.', { duration: 8000 });
        onClose();
        return;
      }
      if (ok) onClose();
    } finally {
      setIsWithdrawing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!isWithdrawing && !v) onClose(); }}>
      <DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-primary" />
            {t("earn.redeemLiquidity")}
          </DialogTitle>
          <DialogDescription>
            Os tokens (incluindo os rendimentos acumulados) serão devolvidos à sua carteira.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-2">
          <div className="rounded-lg border p-3 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Par</span>
              <span className="font-semibold">{position.tokenASymbol}/{position.tokenBSymbol}</span>
            </div>
            {(position.depositedA ?? 0) + (position.depositedB ?? 0) > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t("earn.youDeposited")}</span>
                <span className="text-right text-muted-foreground">
                  {fmt(position.depositedA ?? 0)} {position.tokenASymbol}<br />
                  + {fmt(position.depositedB ?? 0)} {position.tokenBSymbol}
                </span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{t("earn.currentBalance")}</span>
              <span className="font-semibold text-right">
                {fmt(position.currentA)} {position.tokenASymbol}<br />
                + {fmt(position.currentB)} {position.tokenBSymbol}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{t("earn.estimatedValue")}</span>
              <span className="font-semibold">{fmtMoney(currentUsd + feesUsd)}</span>

            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{t("common.earningsAccrued")}</span>
              <span className={`font-semibold ${feesUsd > 0 ? 'text-success' : 'text-muted-foreground'}`}>
                {feesUsd > 0 ? `+${fmtMoney(feesUsd)}` : 'R$ 0,00'}
              </span>
            </div>
          </div>
          {oneSided && (
            <p className="text-xs text-muted-foreground">
              Sua posição está concentrada em {position.currentA > 0 ? position.tokenASymbol : position.tokenBSymbol}: o preço saiu da faixa
              em que sua liquidez estava, então ela foi automaticamente convertida para uma das moedas. O valor total continua o mesmo —
              apenas enquanto o preço estiver fora da faixa a posição não gera novas taxas.
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Você precisa de ~0,01 SOL livre para a taxa de rede. A confirmação pode levar alguns segundos.
          </p>

        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={onClose} disabled={isWithdrawing} className="flex-1">
            {t("common.cancel")}
          </Button>
          <Button onClick={handleConfirm} disabled={!isWalletReady || isWithdrawing} className="flex-1">
            {isWithdrawing ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />{t("earn.redeeming")}</>) : !isWalletReady ? t("common.waitingWallet") : t("common.confirmWithdraw")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
