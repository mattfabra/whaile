
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileText } from "lucide-react";
import { PolicyDetails } from './types';

interface PolicyConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  policyDetails: PolicyDetails | null;
  onConfirm: () => void;
  loading: boolean;
}

export const PolicyConfirmationDialog: React.FC<PolicyConfirmationDialogProps> = ({
  open,
  onOpenChange,
  policyDetails,
  onConfirm,
  loading
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Confirmar Compra de Seguro</DialogTitle>
          <DialogDescription>Revise os detalhes da sua apólice antes de confirmar</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {policyDetails && (
            <>
              <div className="relative bg-muted p-5 rounded-lg flex flex-col items-center justify-center">
                <div className="absolute top-0 right-0 left-0 h-2 bg-primary rounded-t-lg"></div>
                <div className="text-center">
                  <div className="p-3 rounded-full bg-primary/10 mx-auto mb-2">
                    {policyDetails.icon || <FileText className="h-12 w-12 text-primary/70" />}
                  </div>
                  <h3 className="text-lg font-bold mb-1">{policyDetails.service}</h3>
                  <p className="text-sm text-muted-foreground">ID: {policyDetails.id}</p>
                  <div className="mt-3 flex flex-col gap-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Valor Segurado:</span>
                      <span>${policyDetails.coverage}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Base Premium (5%):</span>
                      <span>${policyDetails.premium}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Oracle Fee:</span>
                      <span>${policyDetails.oracleFee}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Network Fee:</span>
                      <span>${policyDetails.networkFee}</span>
                    </div>
                    <div className="flex justify-between font-medium">
                      <span>Total:</span>
                      <span>${policyDetails.total}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Data Início:</span>
                      <span>{policyDetails.startDate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Data Expiração:</span>
                      <span>{policyDetails.expirationDate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Endereço Segurado:</span>
                      <span className="font-mono text-xs">{policyDetails.walletAddress}</span>
                    </div>
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Ao confirmar esta compra, você concorda com os termos e condições da apólice de seguro. 
                Seu pagamento será processado na blockchain e seu NFT de Apólice será cunhado para sua carteira.
              </p>
            </>
          )}
        </div>
        <DialogFooter className="flex justify-end space-x-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={onConfirm} disabled={loading}>
            {loading ? "Processando..." : "Confirmar Compra"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
