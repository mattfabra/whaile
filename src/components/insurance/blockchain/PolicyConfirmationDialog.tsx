
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { PolicyDetails } from "./types";
import { formatCurrency } from "@/lib/utils";
import { Shield, Calendar } from "lucide-react";

interface PolicyConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  policyDetails: PolicyDetails | null;
  onConfirm: () => void;
  loading?: boolean;
}

export const PolicyConfirmationDialog = ({
  open,
  onOpenChange,
  policyDetails,
  onConfirm,
  loading = false,
}: PolicyConfirmationDialogProps) => {
  if (!policyDetails) return null;

  const {
    service,
    coverage,
    premium,
    oracleFee,
    networkFee,
    total,
    id,
    startDate,
    expirationDate,
    walletAddress,
  } = policyDetails;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Confirmar Compra de Seguro
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-muted/30 p-4 rounded-lg space-y-2">
            <h3 className="font-medium">{service}</h3>
            <p className="text-sm text-muted-foreground">
              ID da Apólice: {id}
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Valor Segurado</span>
              <span className="font-medium">{formatCurrency(Number(coverage))}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Prêmio Base</span>
              <span>{formatCurrency(premium)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Taxa de Oracle</span>
              <span>{formatCurrency(oracleFee)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Taxa de Rede</span>
              <span>{formatCurrency(networkFee)}</span>
            </div>

            <Separator />

            <div className="flex justify-between font-medium">
              <span>Total a Pagar</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <span className="text-muted-foreground">Período de Cobertura:</span>{" "}
                <span>{startDate} — {expirationDate}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-green-500" />
              <div>
                <span className="text-muted-foreground">Wallet:</span>{" "}
                <span>{walletAddress}</span>
              </div>
            </div>
          </div>

          <div className="bg-amber-50 dark:bg-amber-950/20 p-3 rounded-md text-xs text-amber-800 dark:text-amber-200">
            Ao confirmar, você autoriza o pagamento do valor total para adquirir esta cobertura.
            Um NFT de apólice será gerado e enviado para sua carteira.
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={onConfirm} disabled={loading}>
            {loading ? "Processando..." : "Confirmar e Adquirir"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
