import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { ConfirmDistortionWave, useConfirmWave } from "@/components/ui/confirm-distortion-wave";
import { useLanguage } from "@/contexts/LanguageContext";

interface StakingConfirmDialogProps {
  open: boolean;
  amountSol: string;
  productTitle: string;
  receiveSymbol: string;
  rateLabel?: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Review shown before the staking deposit is signed. Presentation only: signing starts on Confirm. */
export function StakingConfirmDialog({ open, amountSol, productTitle, receiveSymbol, rateLabel, busy, onConfirm, onCancel }: StakingConfirmDialogProps) {
  const { t } = useLanguage();
  const { active: waveActive, buttonRef, trigger } = useConfirmWave(onConfirm);
  const working = busy || waveActive;
  const row = (label: string, value: string) => (
    <div className="flex items-start justify-between gap-3 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words text-right font-medium">{value}</span>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && !working) onCancel(); }}>
      <DialogContent className="mx-auto max-w-sm overflow-x-hidden">
        <ConfirmDistortionWave
          active={working}
          className="bg-background"
          revealedContent={
            <div className="flex min-h-[10rem] flex-col items-center justify-center gap-2 bg-background p-6 text-center">
              <Loader2 className="h-5 w-5 animate-spin text-foreground" />
              <p className="text-sm font-medium text-foreground">{t("confirm.signingTitle")}</p>
              <p className="text-xs text-muted-foreground">{t("confirm.signingNote")}</p>
            </div>
          }
          overlay={null}
        >
          <DialogHeader>
            <DialogTitle className="text-center text-xl">{t("staking.confirmTitle")}</DialogTitle>
            <DialogDescription className="text-center text-sm text-muted-foreground">{t("staking.confirmDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-4">
            {row(t("staking.confirmYouStake"), `${amountSol} SOL`)}
            {row(t("staking.confirmProduct"), productTitle)}
            {row(t("staking.confirmReceive"), receiveSymbol)}
            {rateLabel ? row(t("earn.estimatedYieldLabel"), rateLabel) : null}
            {row(t("staking.confirmNetworkFee"), t("staking.confirmNetworkFeeValue"))}
            <p className="pt-2 text-xs leading-relaxed text-muted-foreground">{t("staking.confirmQuoteNote")}</p>
          </div>
        </ConfirmDistortionWave>
        <DialogFooter className="static mx-0 mb-0 mt-2 shrink-0 flex-col-reverse gap-2 bg-background p-0 backdrop-blur-none sm:flex-row">
          <Button variant="outline" onClick={onCancel} disabled={working} className="w-full sm:flex-1">{t("common.cancel")}</Button>
          <Button ref={buttonRef} onClick={trigger} disabled={working} className="w-full sm:flex-1">
            {working ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t("common.processing")}</> : t("common.confirmSign")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
