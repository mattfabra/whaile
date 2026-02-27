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
  onConfirm: () => Promise<void>;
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
  const handleConfirm = async () => {
    await confirmation.onConfirm();
    onClose();
  };

  const handleCancel = () => {
    confirmation.onCancel();
    onClose();
  };

  const renderValue = (value: any): string => {
    if (typeof value === 'object' && value !== null) {
      return JSON.stringify(value);
    }
    return String(value);
  };

  const formatKey = (key: string): string => {
    // Convert camelCase to readable format
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .replace(/Token/g, ' Token')
      .replace(/Amount/g, ' Amount')
      .trim();
  };

  const renderTransactionDetails = () => {
    const { action, fromToken, toToken, amount, token, period, collateral, details, originalUsdAmount, fromAmountApprox, toAmountApprox } = confirmation.details;
    
    switch (action) {
      case 'swap':
        return (
          <div className="space-y-2">
            {originalUsdAmount && (
              <div className="flex justify-between items-center">
                <span className="font-medium">Valor informado:</span>
                <span className="text-foreground">${originalUsdAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="font-medium">De:</span>
              <span className="text-foreground">
                {fromToken || confirmation.details.fromTokenName}
                {originalUsdAmount && fromAmountApprox && (
                  <span className="text-sm text-muted-foreground ml-1">
                    (~{fromAmountApprox.toFixed(6)})
                  </span>
                )}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-medium">Para:</span>
              <span className="text-foreground">
                {toToken || confirmation.details.toTokenName}
                {originalUsdAmount && toAmountApprox && (
                  <span className="text-sm text-muted-foreground ml-1">
                    (~{toAmountApprox.toFixed(6)})
                  </span>
                )}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-medium">Quantidade:</span>
              <span className="text-foreground">{amount}</span>
            </div>
          </div>
        );
      
      case 'staking':
        return (
          <div className="space-y-2">
            {originalUsdAmount && (
              <div className="flex justify-between items-center">
                <span className="font-medium">Valor informado:</span>
                <span className="text-foreground">${originalUsdAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="font-medium">Token:</span>
              <span className="text-foreground">
                {token}
                {originalUsdAmount && (
                  <span className="text-sm text-muted-foreground ml-1">
                    (~{amount} {token})
                  </span>
                )}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-medium">Quantidade:</span>
              <span className="text-foreground">{amount}</span>
            </div>
            {period && (
              <div className="flex justify-between items-center">
                <span className="font-medium">Período:</span>
                <span className="text-foreground">{period} dias</span>
              </div>
            )}
          </div>
        );
      
      case 'lending':
        return (
          <div className="space-y-2">
            {originalUsdAmount && (
              <div className="flex justify-between items-center">
                <span className="font-medium">Valor informado:</span>
                <span className="text-foreground">${originalUsdAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="font-medium">Token:</span>
              <span className="text-foreground">
                {token}
                {originalUsdAmount && (
                  <span className="text-sm text-muted-foreground ml-1">
                    (~{amount} {token})
                  </span>
                )}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-medium">Quantidade:</span>
              <span className="text-foreground">{amount}</span>
            </div>
          </div>
        );
      
      case 'borrowing':
        return (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-medium">Token:</span>
              <span className="text-foreground">{token}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-medium">Quantidade:</span>
              <span className="text-foreground">{amount}</span>
            </div>
            {collateral && (
              <div className="flex justify-between items-center">
                <span className="font-medium">Garantia:</span>
                <span className="text-foreground">{collateral}</span>
              </div>
            )}
          </div>
        );
      
      default:
        // Fallback: render all properties safely
        return (
          <div className="space-y-2">
            {Object.entries(confirmation.details).map(([key, value]) => (
              <div key={key} className="flex justify-between items-center">
                <span className="font-medium">{formatKey(key)}:</span>
                <span className="text-foreground">{renderValue(value)}</span>
              </div>
            ))}
          </div>
        );
    }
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
            
            {renderTransactionDetails()}
          </div>

          {/* Institutional Disclaimer */}
          <p className="text-xs text-muted-foreground italic border-t border-border pt-3">
            ⚠️ Alfred fornece informações e simulações. A decisão final é sempre do usuário. Operações com criptoativos envolvem riscos, incluindo perda total do capital.
          </p>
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