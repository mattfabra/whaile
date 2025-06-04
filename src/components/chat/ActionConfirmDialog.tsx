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
import { Check, AlertTriangle, Info, ArrowRightLeft } from "lucide-react";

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
  // Format action title
  const formatActionTitle = (action: string): string => {
    switch (action) {
      case "BUY":
        return "Comprar";
      case "SELL":
        return "Vender";
      case "SWAP":
        return "Trocar (Swap)";
      case "STAKE":
        return "Fazer Staking";
      case "LEND":
        return "Emprestar";
      case "BORROW":
        return "Tomar Empréstimo";
      case "WITHDRAW_STAKE":
        return "Retirar de Staking";
      case "WITHDRAW_LENDING":
        return "Retirar Empréstimo";
      case "REPAY_BORROWING":
        return "Pagar Empréstimo";
      case "TRANSFER":
        return "Transferir";
      case "ACTIVATE_INSURANCE":
        return "Ativar Seguro";
      case "POST_COMMUNITY":
        return "Postar na Comunidade";
      case "SHOW_PORTFOLIO":
        return "Visualizar Portfólio";
      case "CHECK_BALANCE":
        return "Verificar Saldo";
      default:
        return action;
    }
  };

  // Format insurance type
  const formatInsuranceType = (type: string): string => {
    switch (type) {
      case "flight":
        return "Seguro de Cancelamento de Voo";
      case "travel":
        return "Seguro de Viagem";
      case "health":
        return "Seguro de Saúde";
      default:
        return `Seguro (${type})`;
    }
  };

  // Format amount to appropriate decimal places
  const formatAmount = (amount: string): string => {
    if (amount === "all") return "todo o saldo";
    try {
      const value = parseFloat(amount);
      // Para valores grandes como 12000, mostrar sem decimais
      if (value >= 1000) return value.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
      // Para valores menores, mostrar até 6 decimais
      return value.toLocaleString('pt-BR', { maximumFractionDigits: 6 });
    } catch {
      return amount;
    }
  };

  // Format USD value
  const formatUsdValue = (value: string): string => {
    try {
      const numValue = parseFloat(value);
      return `$${numValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    } catch {
      return value;
    }
  };

  // Generate action description - MELHORADO para SWAP
  const getActionDescription = (): string => {
    switch (actionType) {
      case "BUY":
        const buyAmount = params.amount ? formatAmount(params.amount) : "0";
        const usingAmount = params.usingAmount ? formatAmount(params.usingAmount) : "0";
        const usingCrypto = params.usingCrypto || "USDT";
        return `Comprar ${buyAmount} ${params.symbol} usando ${usingAmount} ${usingCrypto}`;
      case "SELL":
        return `Vender ${params.amount === "all" ? "toda a posição de" : formatAmount(params.amount || "0")} ${params.symbol}`;
      case "SWAP":
        const fromAmount = params.fromAmount ? formatAmount(params.fromAmount) : "0";
        const toAmount = params.toAmount ? formatAmount(params.toAmount) : "~";
        return `Trocar ${fromAmount} ${params.fromSymbol} por ${toAmount} ${params.toSymbol}`;
      case "STAKE":
        return `Fazer staking de ${formatAmount(params.amount || "0")} ${params.symbol}`;
      case "LEND":
        return `Emprestar ${formatAmount(params.amount || "0")} ${params.symbol}`;
      case "BORROW":
        return `Tomar empréstimo de ${formatAmount(params.amount || "0")} ${params.symbol} usando ${formatAmount(params.collateralAmount || "0")} ${params.collateralSymbol} como colateral`;
      case "WITHDRAW_STAKE":
        return `Retirar ${formatAmount(params.amount || "0")} ${params.symbol} de staking`;
      case "WITHDRAW_LENDING":
        return `Retirar ${formatAmount(params.amount || "0")} ${params.symbol} emprestado`;
      case "REPAY_BORROWING":
        return `Pagar ${formatAmount(params.amount || "0")} ${params.symbol} emprestado`;
      case "TRANSFER":
        return `Transferir ${formatAmount(params.amount || "0")} ${params.symbol} para ${params.toAddress.slice(0, 6)}...${params.toAddress.slice(-4)} pela rede ${params.network}`;
      case "ACTIVATE_INSURANCE":
        return `Ativar ${formatInsuranceType(params.type)}`;
      case "POST_COMMUNITY":
        return `Postar na comunidade: "${decodeURIComponent(params.content || "")}"`;
      case "SHOW_PORTFOLIO":
        return "Visualizar seu portfólio completo";
      case "CHECK_BALANCE":
        return `Verificar seu saldo de ${params.symbol}`;
      default:
        return "Você deseja confirmar esta ação?";
    }
  };

  // Check if this is a high-risk transaction
  const isHighRisk = (): boolean => {
    return (
      actionType === "TRANSFER" ||
      (actionType === "SELL" && params.amount === "all") ||
      (actionType === "SWAP" && parseFloat(params.fromAmount || "0") > 1000) ||
      (actionType === "BUY" && parseFloat(params.amount || "0") > 1000)
    );
  };

  // Calculate estimated impact on portfolio
  const getPortfolioImpact = (): string => {
    if (actionType === "BUY" || actionType === "SELL" || actionType === "SWAP") {
      if (actionType === "SWAP") {
        return `Esta operação de swap irá trocar seus ${params.fromSymbol} por ${params.toSymbol}. Os valores serão atualizados automaticamente após a confirmação.`;
      }
      return "Esta operação modificará seu portfólio. Os valores serão atualizados automaticamente após a confirmação.";
    }
    return "";
  };

  // Manipulador de evento para o botão cancelar
  const handleCancel = () => {
    onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            {isHighRisk() ? (
              <AlertTriangle className="h-5 w-5 text-destructive" />
            ) : actionType === "SWAP" ? (
              <ArrowRightLeft className="h-5 w-5 text-blue-500" />
            ) : (
              <Check className="h-5 w-5 text-primary" />
            )}
            {formatActionTitle(actionType)}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {getActionDescription()}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="flex flex-col gap-3 py-4">
          {/* Additional transaction details */}
          {actionType === "SWAP" && (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Enviando:</span>
                <span className="font-medium">{formatAmount(params.fromAmount || "0")} {params.fromSymbol}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Recebendo:</span>
                <span className="font-medium text-green-600">{formatAmount(params.toAmount || "0")} {params.toSymbol}</span>
              </div>
              {params.exchangeRate && (
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Taxa de Câmbio:</span>
                  <span className="text-xs">1 {params.fromSymbol} = {params.exchangeRate} {params.toSymbol}</span>
                </div>
              )}
            </>
          )}

          {actionType !== "SWAP" && params.symbol && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Token:</span>
              <span className="font-medium">{params.symbol}</span>
            </div>
          )}

          {actionType !== "SWAP" && params.amount && params.amount !== "all" && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Quantidade:</span>
              <span className="font-medium">{formatAmount(params.amount)} {params.symbol}</span>
            </div>
          )}

          {params.usingAmount && actionType !== "SWAP" && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Pagando:</span>
              <span className="font-medium">{formatAmount(params.usingAmount)} {params.usingCrypto || 'USDT'}</span>
            </div>
          )}

          {params.price && actionType !== "SWAP" && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Preço Unitário:</span>
              <span className="font-medium">1 {params.symbol} = {formatAmount(params.price)} {params.usingCrypto || 'USDT'}</span>
            </div>
          )}

          {params.equivalentValue && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Valor Equivalente:</span>
              <span className="font-medium">{formatUsdValue(params.equivalentValue)}</span>
            </div>
          )}

          {params.paymentCurrency && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Moeda de Pagamento:</span>
              <span className="font-medium">{params.paymentCurrency}</span>
            </div>
          )}

          {params.toAddress && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Endereço:</span>
              <span className="font-medium text-xs overflow-hidden text-ellipsis">{params.toAddress}</span>
            </div>
          )}

          {params.network && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Rede:</span>
              <span className="font-medium">{params.network}</span>
            </div>
          )}

          {/* Portfolio impact notice */}
          {getPortfolioImpact() && (
            <div className="mt-3 p-3 bg-primary/10 rounded-lg">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 text-primary mt-0.5" />
                <p className="text-xs">{getPortfolioImpact()}</p>
              </div>
            </div>
          )}

          {isHighRisk() && (
            <div className="mt-2 p-3 bg-destructive/10 rounded-lg">
              <p className="text-sm text-destructive flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>Esta é uma transação de alto risco. Por favor, verifique todos os detalhes cuidadosamente antes de confirmar.</span>
              </p>
            </div>
          )}

          <div className="mt-2 p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              {actionType === "SWAP" ? 
                "Esta operação de swap será processada instantaneamente. Verifique os valores antes de confirmar." :
                "Esta ação será processada pelo sistema. Verifique os detalhes antes de confirmar."
              }
            </p>
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleCancel}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-primary hover:bg-primary/90">
            Confirmar {actionType === "SWAP" ? "Swap" : ""}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
