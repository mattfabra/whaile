
import { Card } from "@/components/ui/card";

interface SwapDetailsProps {
  selectedCrypto: string;
  targetCrypto: string;
  amount: string;
  estimatedTargetAmount: string;
  swapDetails: {
    fee: number;
    slippageAmount: number;
    netAmount: number;
  };
  slippage: number;
}

// Helper for Brazilian number formatting
const formatCryptoAmount = (amount: number): string => {
  return amount.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 8
  });
};

export const SwapDetails = ({
  selectedCrypto,
  targetCrypto,
  amount,
  estimatedTargetAmount,
  swapDetails,
  slippage
}: SwapDetailsProps) => {
  return (
    <Card className="p-3 mt-2 bg-muted/5 border border-border">
      <h3 className="text-sm font-semibold mb-2">Detalhes da Transação</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Taxa de Swap (0,5%):</span>
          <span>{formatCryptoAmount(swapDetails.fee)} {targetCrypto}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Slippage ({slippage}%):</span>
          <span>{formatCryptoAmount(swapDetails.slippageAmount)} {targetCrypto}</span>
        </div>
        <div className="flex justify-between font-medium">
          <span>Valor líquido após taxas:</span>
          <span>{formatCryptoAmount(swapDetails.netAmount)} {targetCrypto}</span>
        </div>
        <div className="pt-2 border-t border-border mt-2 text-xs">
          Você está trocando {amount} {selectedCrypto} por aproximadamente {formatCryptoAmount(swapDetails.netAmount)} {targetCrypto}
        </div>
      </div>
    </Card>
  );
};
