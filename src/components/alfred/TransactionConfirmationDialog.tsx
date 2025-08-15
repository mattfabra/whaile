import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import { TransactionConfirmation } from '@/hooks/useAlfredChat';

interface TransactionConfirmationDialogProps {
  confirmation: TransactionConfirmation | null;
  onConfirm?: () => Promise<void>;
  onCancel: () => void;
}

export const TransactionConfirmationDialog: React.FC<TransactionConfirmationDialogProps> = ({
  confirmation,
  onConfirm,
  onCancel
}) => {
  const [isExecuting, setIsExecuting] = React.useState(false);

  if (!confirmation) return null;

  const handleConfirm = async () => {
    if (!onConfirm) return;
    
    setIsExecuting(true);
    try {
      await onConfirm();
    } finally {
      setIsExecuting(false);
    }
  };

  const getActionIcon = () => {
    switch (confirmation.type) {
      case 'stake':
      case 'lend':
        return <CheckCircle className="h-6 w-6 text-green-500" />;
      case 'unstake':
      case 'sell':
        return <AlertTriangle className="h-6 w-6 text-yellow-500" />;
      case 'swap':
      case 'buy':
        return <CheckCircle className="h-6 w-6 text-blue-500" />;
      case 'borrow':
        return <AlertTriangle className="h-6 w-6 text-orange-500" />;
      default:
        return <CheckCircle className="h-6 w-6 text-primary" />;
    }
  };

  const getActionLabel = () => {
    switch (confirmation.type) {
      case 'stake': return 'Fazer Stake';
      case 'unstake': return 'Retirar Stake';
      case 'swap': return 'Trocar Moedas';
      case 'lend': return 'Emprestar';
      case 'borrow': return 'Pedir Emprestado';
      case 'buy': return 'Comprar';
      case 'sell': return 'Vender';
      default: return 'Executar Ação';
    }
  };

  return (
    <Dialog open={true} onOpenChange={() => !isExecuting && onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            {getActionIcon()}
            <DialogTitle className="text-lg">
              {confirmation.title}
            </DialogTitle>
          </div>
          <DialogDescription className="text-left">
            {confirmation.description}
          </DialogDescription>
        </DialogHeader>

        {/* Transaction Details */}
        <Card className="p-4 bg-muted/50">
          <h4 className="font-medium mb-3 text-sm">Detalhes da Transação:</h4>
          <div className="space-y-2">
            {Object.entries(confirmation.details).map(([key, value]) => (
              <div key={key} className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground capitalize">
                  {key.replace(/([A-Z])/g, ' $1').toLowerCase()}:
                </span>
                <span className="font-medium">
                  {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Warning */}
        <div className="flex items-start gap-2 p-3 bg-yellow-50 dark:bg-yellow-950/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
          <AlertTriangle className="h-4 w-4 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-yellow-800 dark:text-yellow-200">
            <p className="font-medium">Atenção!</p>
            <p>Esta ação não pode ser desfeita. Verifique todos os detalhes antes de confirmar.</p>
          </div>
        </div>

        <DialogFooter className="flex gap-3 sm:gap-3">
          <Button 
            variant="outline" 
            onClick={onCancel}
            disabled={isExecuting}
            className="flex-1"
          >
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirm}
            disabled={isExecuting}
            className="flex-1"
          >
            {isExecuting ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-current border-r-transparent rounded-full animate-spin" />
                Executando...
              </div>
            ) : (
              getActionLabel()
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};