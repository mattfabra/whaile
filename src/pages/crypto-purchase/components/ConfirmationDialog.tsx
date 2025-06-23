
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

interface ConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  safeSymbol: string;
  amount: string;
  rate: number;
  paymentMethod: string;
  calculateCrypto: () => string;
  getPriceBySymbol: (symbol: string) => any;
  onConfirm: (e: React.MouseEvent) => void;
  onCancel: (e: React.MouseEvent) => void;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  open,
  onOpenChange,
  safeSymbol,
  amount,
  rate,
  paymentMethod,
  calculateCrypto,
  getPriceBySymbol,
  onConfirm,
  onCancel
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Confirmar Compra</DialogTitle>
          <DialogDescription>
            Verifique os detalhes antes de prosseguir com a compra
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <div className="bg-muted p-4 rounded-lg space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Você está comprando:</span>
              <span className="font-medium">{calculateCrypto()} {safeSymbol}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Preço unitário:</span>
              <span className="flex items-center gap-1">
                ${rate.toLocaleString()}
                {getPriceBySymbol(safeSymbol) ? (
                  <span className="text-green-600 text-xs">●</span>
                ) : (
                  <span className="text-yellow-600 text-xs">●</span>
                )}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Método de pagamento:</span>
              <span>{paymentMethod === "card" ? "Cartão" : "Saldo"}</span>
            </div>
            <div className="border-t pt-2 mt-1">
              <div className="flex justify-between font-medium">
                <span>Total:</span>
                <span>${amount}</span>
              </div>
            </div>
          </div>
        </div>
        <DialogFooter className="flex sm:justify-between gap-3">
          <Button variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
          <Button onClick={onConfirm}>
            Confirmar Compra
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
