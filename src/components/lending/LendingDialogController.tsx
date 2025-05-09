
import { useState, ReactNode } from "react";
import { LendingDialog } from "./LendingDialog";
import { BorrowingDialog } from "./borrowing";

type DialogType = "lend" | "borrow" | null;
type SuccessCallback = (id: string) => void;

export interface LendingDialogControllerReturn {
  openLendingDialog: (asset: string, onSuccess?: SuccessCallback) => void;
  openBorrowingDialog: (asset: string, onSuccess?: SuccessCallback) => void;
  closeDialog: () => void;
  dialogElements: ReactNode;
}

export function LendingDialogController(): LendingDialogControllerReturn {
  const [dialogType, setDialogType] = useState<DialogType>(null);
  const [selectedAsset, setSelectedAsset] = useState<string>("");
  const [successCallback, setSuccessCallback] = useState<SuccessCallback | undefined>(undefined);
  
  const openLendingDialog = (asset: string, onSuccess?: SuccessCallback) => {
    setSelectedAsset(asset);
    setDialogType("lend");
    setSuccessCallback(() => onSuccess);
  };
  
  const openBorrowingDialog = (asset: string, onSuccess?: SuccessCallback) => {
    setSelectedAsset(asset);
    setDialogType("borrow");
    setSuccessCallback(() => onSuccess);
  };
  
  const closeDialog = () => {
    setDialogType(null);
  };
  
  const handleSuccess = (id: string) => {
    if (successCallback) {
      successCallback(id);
    }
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
          onSuccess={handleSuccess}
        />
        <BorrowingDialog
          open={dialogType === "borrow"} 
          onClose={closeDialog}
          asset={selectedAsset}
          onSuccess={handleSuccess}
        />
      </>
    )
  };
}
