
import { useState, ReactNode } from "react";
import { LendingDialog } from "./LendingDialog";
import { BorrowingDialog } from "./BorrowingDialog";

type DialogType = "lend" | "borrow" | null;

export interface LendingDialogControllerReturn {
  openLendingDialog: (asset: string) => void;
  openBorrowingDialog: (asset: string) => void;
  closeDialog: () => void;
  dialogElements: ReactNode;
}

export function LendingDialogController(): LendingDialogControllerReturn {
  const [dialogType, setDialogType] = useState<DialogType>(null);
  const [selectedAsset, setSelectedAsset] = useState<string>("");
  
  const openLendingDialog = (asset: string) => {
    setSelectedAsset(asset);
    setDialogType("lend");
  };
  
  const openBorrowingDialog = (asset: string) => {
    setSelectedAsset(asset);
    setDialogType("borrow");
  };
  
  const closeDialog = () => {
    setDialogType(null);
  };
  
  return {
    openLendingDialog,
    openBorrowingDialog,
    closeDialog,
    dialogElements: (
      <>
        <LendingDialog 
          open={dialogType === "lend"} 
          onClose={closeDialog}
          asset={selectedAsset}
        />
        <BorrowingDialog
          open={dialogType === "borrow"} 
          onClose={closeDialog}
          asset={selectedAsset}
        />
      </>
    )
  };
}
