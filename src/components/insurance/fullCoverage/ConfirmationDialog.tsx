
import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface PremiumsSummary {
  blockchain: string;
  p2p: string;
  discount: string;
  total: string;
}

interface ConfirmationDialogProps {
  showConfirmation: boolean;
  setShowConfirmation: (show: boolean) => void;
  coverageAmount: string;
  premiums: PremiumsSummary;
  loading: boolean;
  confirmPurchase: () => void;
}

export function ConfirmationDialog({
  showConfirmation,
  setShowConfirmation,
  coverageAmount,
  premiums,
  loading,
  confirmPurchase,
}: ConfirmationDialogProps) {
  return (
    <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirmar Ativação de Seguro</DialogTitle>
          <DialogDescription>
            Verifique os detalhes antes de confirmar sua compra.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <div className="bg-muted p-4 rounded-lg space-y-2 mb-4">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Cobertura:</span>
              <span className="font-medium">${coverageAmount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Blockchain Premium:</span>
              <span>${premiums.blockchain}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">P2P Premium:</span>
              <span>${premiums.p2p}</span>
            </div>
            <div className="flex justify-between text-green-600">
              <span>Desconto:</span>
              <span>-${premiums.discount}</span>
            </div>
            <div className="border-t pt-2 mt-1">
              <div className="flex justify-between font-medium">
                <span>Total a pagar:</span>
                <span>${premiums.total}</span>
              </div>
            </div>
          </div>
          <p className="text-sm text-muted-foreground mb-2">
            Ao confirmar, você concorda com os termos do Full Coverage Pack:
          </p>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc pl-5">
            <li>A cobertura é ativada imediatamente após a confirmação</li>
            <li>O período inicial de seguro é de 30 dias</li>
            <li>O pacote pode ser cancelado a qualquer momento, com reembolso proporcional</li>
          </ul>
        </div>
        <DialogFooter className="flex sm:justify-between gap-3">
          <Button
            variant="outline"
            onClick={() => setShowConfirmation(false)}
          >
            Cancelar
          </Button>
          <Button 
            onClick={confirmPurchase}
            disabled={loading}
          >
            {loading ? "Processando..." : "Confirmar Compra"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
