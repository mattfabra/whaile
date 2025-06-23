
import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

interface SuccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  safeSymbol: string;
  calculateCrypto: () => string;
  onComplete: (e: React.MouseEvent) => void;
}

export const SuccessDialog: React.FC<SuccessDialogProps> = ({
  open,
  onOpenChange,
  safeSymbol,
  calculateCrypto,
  onComplete
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Compra Realizada com Sucesso!</DialogTitle>
        </DialogHeader>
        <div className="py-6 text-center">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              width="32" 
              height="32" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              className="text-green-600 dark:text-green-400"
            >
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          </div>
          <h3 className="font-medium text-xl mb-2">Parabéns!</h3>
          <p className="text-muted-foreground mb-4">
            Você acabou de adquirir {calculateCrypto()} {safeSymbol}
          </p>
          <div className="bg-muted p-3 rounded-md inline-block">
            <div className="flex justify-between gap-8">
              <span className="text-muted-foreground">ID da transação:</span>
              <span className="font-mono text-xs">
                {Math.random().toString(36).substring(2, 10).toUpperCase()}
              </span>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button className="w-full" onClick={onComplete}>
            Concluir
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
