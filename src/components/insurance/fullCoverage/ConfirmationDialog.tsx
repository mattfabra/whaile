
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Package, Shield } from "lucide-react";

interface ConfirmationDialogProps {
  showConfirmation: boolean;
  setShowConfirmation: (show: boolean) => void;
  coverageAmount: string;
  premiums: {
    blockchain: string;
    p2p: string;
    discount: string;
    total: string;
    discountPercent: string;
  };
  confirmPurchase: () => void;
  loading: boolean;
}

export const ConfirmationDialog = ({
  showConfirmation,
  setShowConfirmation,
  coverageAmount,
  premiums,
  confirmPurchase,
  loading,
}: ConfirmationDialogProps) => {
  const { blockchain, p2p, discount, total, discountPercent } = premiums;

  return (
    <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-amber-500" />
            Confirmar Compra do Full Coverage Pack
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-amber-50 dark:bg-amber-900/20 p-4 rounded-lg">
            <h3 className="font-medium text-center">Cobertura Total</h3>
            <p className="text-2xl font-bold text-center mt-1">
              ${parseFloat(coverageAmount).toLocaleString()}
            </p>
            <p className="text-xs text-center text-muted-foreground mt-1">
              Proteção ativa por 180 dias
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Blockchain Insurance (5%)</span>
              <span>${blockchain}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">P2P Insurance (3%)</span>
              <span>${p2p}</span>
            </div>

            <div className="flex justify-between text-green-600">
              <span className="text-sm">Desconto Full Pack ({discountPercent}%)</span>
              <span>-${discount}</span>
            </div>

            <Separator />

            <div className="flex justify-between font-medium">
              <span>Total a Pagar</span>
              <span>${total}</span>
            </div>
          </div>

          <div className="bg-muted/50 p-3 rounded-md">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <p className="text-xs">
                Ao confirmar, um NFT de apólice será criado e enviado para sua carteira
                com todos os detalhes da sua cobertura.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setShowConfirmation(false)}>
            Cancelar
          </Button>
          <Button
            onClick={confirmPurchase}
            disabled={loading}
            className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700"
          >
            {loading ? "Processando..." : "Confirmar Compra"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
