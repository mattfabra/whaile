
import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Shield, DollarSign, Clock, AlertTriangle } from "lucide-react";

export interface InsuranceConfirmationData {
  type: 'blockchain' | 'p2p' | 'fullCoverage';
  amount: number;
  premium?: number;
  token?: string;
  duration?: string;
  riskType?: string;
  poolName?: string;
  apy?: number;
  coverageAmount?: number;
  paymentAsset?: string;
}

interface InsuranceConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: InsuranceConfirmationData | null;
  currentBalance: number;
  onConfirm: () => void;
  isLoading: boolean;
}

export const InsuranceConfirmationDialog: React.FC<InsuranceConfirmationDialogProps> = ({
  open,
  onOpenChange,
  data,
  currentBalance,
  onConfirm,
  isLoading
}) => {
  const getTitle = () => {
    if (!data) return 'Confirmar Transação';
    switch (data.type) {
      case 'blockchain':
        return 'Confirmar Seguro Blockchain';
      case 'p2p':
        return 'Confirmar Contribuição P2P';
      case 'fullCoverage':
        return 'Confirmar Full Coverage Pack';
      default:
        return 'Confirmar Transação';
    }
  };

  const getIcon = () => {
    if (!data) return <Shield className="h-5 w-5" />;
    switch (data.type) {
      case 'blockchain':
        return <Shield className="h-5 w-5 text-blue-500" />;
      case 'p2p':
        return <DollarSign className="h-5 w-5 text-green-500" />;
      case 'fullCoverage':
        return <Shield className="h-5 w-5 text-purple-500" />;
      default:
        return <Shield className="h-5 w-5" />;
    }
  };

  const transactionAmount = data ? (data.premium || data.amount) : 0;
  const newBalance = currentBalance - transactionAmount;
  const isInsufficientBalance = transactionAmount > currentBalance;
  
  // Get the currency symbol to display
  const currencySymbol = data?.token || 'USD';
  const isUSDStablecoin = currencySymbol === 'USDT' || currencySymbol === 'USDC' || currencySymbol === 'USD';
  
  // Format amount with appropriate currency
  const formatAmount = (amount: number) => {
    if (isUSDStablecoin) {
      return `$${amount.toFixed(2)}`;
    } else {
      return `${amount.toFixed(6)} ${currencySymbol}`;
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            {getIcon()}
            {getTitle()}
          </AlertDialogTitle>
          <AlertDialogDescription>
            Revise os detalhes da sua transação antes de confirmar.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {!data ? (
          <div className="p-4">
            <p>Nenhum dado de transação disponível</p>
          </div>
        ) : (
        <div className="space-y-4 py-4">
          {/* Transaction Details */}
          <div className="space-y-3">
            {data.type === 'blockchain' && (
              <>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Cobertura</span>
                  <span className="font-medium">${data.coverageAmount?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Tipo de Risco</span>
                  <Badge variant="outline">{data.riskType}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Duração</span>
                  <span className="text-sm">{data.duration}</span>
                </div>
              </>
            )}

            {data.type === 'p2p' && (
              <>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Pool</span>
                  <span className="font-medium">{data.poolName}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Token</span>
                  <Badge variant="outline">{data.token}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">APY Estimado</span>
                  <span className="text-green-600 font-medium">{data.apy?.toFixed(2)}%</span>
                </div>
              </>
            )}

            {data.type === 'fullCoverage' && (
              <>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Cobertura Total</span>
                  <span className="font-medium">${data.coverageAmount?.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Duração</span>
                  <span className="text-sm">30 dias</span>
                </div>
              </>
            )}
          </div>

          <Separator />

          {/* Financial Impact */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">
                {data.type === 'p2p' ? 'Valor Contribuição' : 'Prêmio Total'}
              </span>
              <span className="font-medium">{formatAmount(transactionAmount)}</span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Saldo Atual</span>
              <span className="font-medium">{formatAmount(currentBalance)}</span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Novo Saldo</span>
              <span className={`font-medium ${newBalance < 0 ? 'text-red-500' : 'text-green-600'}`}>
                {formatAmount(newBalance)}
              </span>
            </div>
          </div>

          {isInsufficientBalance && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <span className="text-sm text-red-700">
                Saldo insuficiente para esta transação
              </span>
            </div>
          )}
        </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction 
            onClick={onConfirm}
            disabled={isLoading || isInsufficientBalance || !data}
            className="min-w-[100px]"
          >
            {isLoading ? 'Processando...' : 'Confirmar'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
