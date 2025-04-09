
import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, X, AlertTriangle, ExternalLink, ShoppingCart, ArrowRightLeft, Wallet } from "lucide-react";

interface ActionConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actionType: string;
  params: Record<string, string>;
  onConfirm: () => void;
}

export const ActionConfirmDialog: React.FC<ActionConfirmDialogProps> = ({
  open,
  onOpenChange,
  actionType,
  params,
  onConfirm,
}) => {
  const getActionTitle = () => {
    switch (actionType) {
      case "BUY":
        return "🛒 Confirmação de Compra";
      case "SELL":
        return "💰 Confirmação de Venda";
      case "SWAP":
        return "🔄 Confirmação de Swap";
      case "STAKE":
        return "🔐 Confirmação de Staking";
      case "LEND":
        return "📈 Confirmação de Empréstimo";
      case "BORROW":
        return "💸 Confirmação de Empréstimo";
      case "WITHDRAW_STAKE":
        return "🔓 Confirmação de Saque (Staking)";
      case "WITHDRAW_LENDING":
        return "💹 Confirmação de Retirada (Lending)";
      case "REPAY_BORROWING":
        return "💳 Confirmação de Pagamento";
      case "TRANSFER":
        return "🚨 Confirmação de Envio Externo";
      default:
        return "Confirmar Ação";
    }
  };

  const getActionIcon = () => {
    switch (actionType) {
      case "BUY":
        return <ShoppingCart className="h-5 w-5 text-primary" />;
      case "SELL":
        return <Wallet className="h-5 w-5 text-amber-500" />;
      case "SWAP":
        return <ArrowRightLeft className="h-5 w-5 text-emerald-500" />;
      case "TRANSFER":
        return <ExternalLink className="h-5 w-5 text-red-500" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-amber-500" />;
    }
  };

  const renderActionDetails = () => {
    switch (actionType) {
      case "BUY":
        return (
          <div className="space-y-2">
            <p>Você está prestes a comprar:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{params.amount || params.usingAmount} {params.symbol}</li>
              <li>Usando: {params.usingAmount || "—"} {params.usingSymbol || "USDT"}</li>
              <li>Taxa estimada: 0.0003 {params.symbol}</li>
            </ul>
          </div>
        );
      
      case "SELL":
        return (
          <div className="space-y-2">
            <p>Você está prestes a vender:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{params.amount} {params.symbol}</li>
              <li>Valor: ~{parseFloat(params.amount) * 40000} USDT</li>
              <li>Taxa estimada: 0.0002 {params.symbol}</li>
            </ul>
          </div>
        );
        
      case "SWAP":
        return (
          <div className="space-y-2">
            <p>Você está prestes a trocar:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{params.fromAmount} {params.fromSymbol}</li>
              <li>Para receber: ~{parseFloat(params.fromAmount) * 15} {params.toSymbol}</li>
              <li>Taxa de swap: 0.3%</li>
            </ul>
          </div>
        );
        
      case "STAKE":
        return (
          <div className="space-y-2">
            <p>Você está prestes a fazer stake de:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{params.amount} {params.symbol}</li>
              <li>APY estimado: 5.2%</li>
              <li>Período mínimo: 7 dias</li>
            </ul>
          </div>
        );
        
      case "LEND":
        return (
          <div className="space-y-2">
            <p>Você está prestes a emprestar:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{params.amount} {params.symbol}</li>
              <li>APY estimado: 3.8%</li>
              <li>Taxa: 0.1%</li>
            </ul>
          </div>
        );
        
      case "BORROW":
        return (
          <div className="space-y-2">
            <p>Você está prestes a tomar emprestado:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{params.amount} {params.symbol}</li>
              <li>Colateral: {params.collateralAmount} {params.collateralSymbol}</li>
              <li>Taxa de juros: 7.2% APR</li>
              <li>LTV: 75%</li>
            </ul>
          </div>
        );
        
      case "WITHDRAW_STAKE":
        return (
          <div className="space-y-2">
            <p>Você está prestes a sacar do staking:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{params.amount} {params.symbol}</li>
              <li>Recompensas acumuladas: ~0.002 {params.symbol}</li>
            </ul>
          </div>
        );
        
      case "WITHDRAW_LENDING":
        return (
          <div className="space-y-2">
            <p>Você está prestes a retirar do empréstimo:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{params.amount} {params.symbol}</li>
              <li>Juros acumulados: ~{parseFloat(params.amount) * 0.03} {params.symbol}</li>
            </ul>
          </div>
        );
        
      case "REPAY_BORROWING":
        return (
          <div className="space-y-2">
            <p>Você está prestes a pagar do empréstimo:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{params.amount} {params.symbol}</li>
              <li>Dívida restante: ~{parseFloat(params.amount) * 1.2} {params.symbol}</li>
            </ul>
          </div>
        );
        
      case "TRANSFER":
        return (
          <div className="space-y-2">
            <p>Você está prestes a ENVIAR:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>{params.amount} {params.symbol}</li>
              <li>Para: {params.toAddress}</li>
              <li>Rede: {params.network}</li>
              <li>Taxa estimada: 0.0001 {params.symbol}</li>
            </ul>
            <div className="mt-4 p-3 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded-md">
              <p className="text-sm font-medium flex items-center">
                <AlertTriangle className="h-4 w-4 mr-2" />
                Essa ação é irreversível.
              </p>
            </div>
          </div>
        );
        
      default:
        return (
          <div className="space-y-2">
            <p>Você está prestes a executar esta ação:</p>
            <div className="grid grid-cols-2 gap-2 rounded-md border p-4">
              {Object.entries(params).map(([key, value]) => (
                <div key={key} className="contents">
                  <div className="text-sm font-medium text-muted-foreground capitalize">{key}:</div>
                  <div className="text-sm">{value}</div>
                </div>
              ))}
            </div>
          </div>
        );
    }
  };

  const isHighRiskAction = actionType === "TRANSFER";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {getActionIcon()}
            {getActionTitle()}
          </DialogTitle>
          <DialogDescription>
            Por favor confirme os detalhes da sua transação.
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          {renderActionDetails()}
        </div>
        
        <DialogFooter className="sm:justify-between">
          <Button
            type="button"
            variant="outline"
            className="gap-1"
            onClick={() => onOpenChange(false)}
          >
            <X className="h-4 w-4" /> Cancelar
          </Button>
          <Button
            type="button"
            variant={isHighRiskAction ? "destructive" : "default"}
            className="gap-1"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            <Check className="h-4 w-4" /> Confirmar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
