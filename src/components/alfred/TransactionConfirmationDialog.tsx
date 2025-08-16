import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle } from 'lucide-react';

interface TransactionConfirmation {
  action: string;
  details: Record<string, any>;
  onConfirm: () => void;
  onCancel: () => void;
}

interface TransactionConfirmationDialogProps {
  confirmation: TransactionConfirmation;
  onClose: () => void;
}

export const TransactionConfirmationDialog: React.FC<TransactionConfirmationDialogProps> = ({
  confirmation,
  onClose,
}) => {
  const handleConfirm = () => {
    confirmation.onConfirm();
    onClose();
  };

  const handleCancel = () => {
    confirmation.onCancel();
    onClose();
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-primary" />
            Confirmação de {confirmation.action}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Você quer confirmar esta ação?
          </p>
          
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-medium">Ação:</span>
              <span className="text-primary">{confirmation.action}</span>
            </div>
            
            {Object.entries(confirmation.details).map(([key, value]) => (
              <div key={key} className="flex justify-between items-center">
                <span className="font-medium capitalize">{key}:</span>
                <span className="text-foreground">{value}</span>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            onClick={handleCancel}
            variant="outline"
            className="flex items-center gap-2"
          >
            <XCircle className="h-4 w-4" />
            Cancelar
          </Button>
          <Button
            onClick={handleConfirm}
            className="flex items-center gap-2"
          >
            <CheckCircle className="h-4 w-4" />
            Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};