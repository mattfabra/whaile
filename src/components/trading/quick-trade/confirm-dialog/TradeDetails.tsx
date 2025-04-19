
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
              {numericAmount.toFixed(2)} USDT
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">Você receberá:</span>
            <span className="font-medium">
              {buyAmount} {selectedCrypto}
            </span>
          </div>
        </>
      )}
      
      {tradeType === "sell" && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">Venda:</span>
          <span className="font-medium">
            {numericAmount.toFixed(6)} {selectedCrypto}
          </span>
        </div>
      )}
      
      {tradeType === "swap" && (
        <>
          <div className="flex justify-between">
            <span className="text-muted-foreground">De:</span>
            <span className="font-medium">
              {numericAmount.toFixed(6)} {selectedCrypto}
            </span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-muted-foreground">Para:</span>
            <span className="font-medium">
              {swapAmount} {targetCrypto}
            </span>
          </div>
        </>
      )}

      {tradeType === "buy" && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">Custo Total:</span>
          <span className="font-medium">
            ${numericAmount.toLocaleString('en-US', {maximumFractionDigits: 2})}
          </span>
        </div>
      )}
      
      {tradeType === "sell" && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">Valor a receber:</span>
          <span className="font-medium">
            ${totalValue.toLocaleString('en-US', {maximumFractionDigits: 2})} USDT
          </span>
        </div>
      )}
      
      <div className="flex justify-between">
        <span className="text-muted-foreground">Preço:</span>
        <span className="font-medium">
          ${sourcePrice.toLocaleString('en-US', {maximumFractionDigits: 2})} por {selectedCrypto}
        </span>
      </div>
      
      {tradeType === "swap" && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">Preço de destino:</span>
          <span className="font-medium">
            ${targetPrice.toLocaleString('en-US', {maximumFractionDigits: 2})} por {targetCrypto}
          </span>
        </div>
      )}
    </div>
  );
}
