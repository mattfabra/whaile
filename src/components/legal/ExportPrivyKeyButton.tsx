import React, { useState } from "react";
import { useExportWallet } from "@privy-io/react-auth/solana";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { EXPORT_KEY_WARNING } from "@/config/legal";

export const ExportPrivyKeyButton: React.FC<{ address: string }> = ({ address }) => {
  const { exportWallet } = useExportWallet();
  const [open, setOpen] = useState(false);

  const handleExport = async () => {
    setOpen(false);
    try {
      await exportWallet({ address });
    } catch {
      toast.error("Não foi possível abrir a exportação agora. Tente novamente.");
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" className="w-full" onClick={() => setOpen(true)}>
        Exportar chave privada
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Exportar chave privada</AlertDialogTitle>
            <AlertDialogDescription>{EXPORT_KEY_WARNING}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleExport}>Continuar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
