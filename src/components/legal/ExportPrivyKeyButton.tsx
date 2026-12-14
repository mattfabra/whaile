import React, { useState } from "react";
import { useExportWallet } from "@privy-io/react-auth/solana";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";

export const ExportPrivyKeyButton: React.FC<{ address: string }> = ({ address }) => {
  const { exportWallet } = useExportWallet();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);

  const handleExport = async () => {
    setOpen(false);
    try {
      await exportWallet({ address });
    } catch {
      toast.error(t("exportKey.openError"));
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" className="w-full" onClick={() => setOpen(true)}>
        {t("exportKey.button")}
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("exportKey.title")}</AlertDialogTitle>
            <AlertDialogDescription>{t("exportKey.warning")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleExport}>{t("common.continue")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
