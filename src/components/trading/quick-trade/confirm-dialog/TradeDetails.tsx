
import { CryptoPrice } from "@/services/crypto/types";

interface TradeDetailsProps {
  tradeType: "buy" | "sell" | "swap";
  selectedCrypto: string;
  targetCrypto: string;
  numericAmount: number;
  totalValue: number;
  sourcePrice: number;
  targetPrice: number;
  buyAmount: string;
  swapAmount: string;
}

// Helper function for Brazilian number formatting
const formatBrazilianCurrency = (value: number): string => {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).replace('R$', '$');
};

// Helper for formatting crypto amounts
const formatCryptoAmount = (amount: number | string): string => {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  return numAmount.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 8
  });
};

export function TradeDetails({
  tradeType,
  selectedCrypto,
  targetCrypto,
  numericAmount,
  totalValue,
  sourcePrice,
  targetPrice,
  buyAmount,
  swapAmount
}: TradeDetailsProps) {
  return (
    <div className="space-y-2 text-sm">
      {tradeType === "buy" && (
        <>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Pagamento:</span>
            <span className="font-medium">
              {formatCryptoAmount(numericAmount)} USDT
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">Você receberá:</span>
            <span className="font-medium">
              {formatCryptoAmount(buyAmount)} {selectedCrypto}
            </span>
          </div>
        </>
      )}
      
      {tradeType === "sell" && (
        <>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Venda:</span>
            <span className="font-medium">
              {formatCryptoAmount(numericAmount)} {selectedCrypto}
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">Você receberá:</span>
            <span className="font-medium">
              {formatBrazilianCurrency(totalValue)} USDT
            </span>
          </div>
        </>
      )}
      
      {tradeType === "swap" && (
        <>
          <div className="flex justify-between">
            <span className="text-muted-foreground">De:</span>
            <span className="font-medium">
              {formatCryptoAmount(numericAmount)} {selectedCrypto}
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">Para:</span>
            <span className="font-medium">
              {formatCryptoAmount(swapAmount)} {targetCrypto}
            </span>
          </div>
        </>
      )}

      {tradeType === "buy" && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">Custo Total:</span>
          <span className="font-medium">
            {formatBrazilianCurrency(numericAmount)}
          </span>
        </div>
      )}
      
      {tradeType === "sell" && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">Valor a receber:</span>
          <span className="font-medium">
            {formatBrazilianCurrency(totalValue)}
          </span>
        </div>
      )}
      
      <div className="flex justify-between">
        <span className="text-muted-foreground">Preço:</span>
        <span className="font-medium">
          {formatBrazilianCurrency(sourcePrice)} por {selectedCrypto}
        </span>
      </div>
      
      {tradeType === "swap" && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">Preço de destino:</span>
          <span className="font-medium">
            {formatBrazilianCurrency(targetPrice)} por {targetCrypto}
          </span>
        </div>
      )}
    </div>
  );
}
