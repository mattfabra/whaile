
import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CreditCard, Wallet, Info, Shield } from "lucide-react";

interface PurchaseFormProps {
  amount: string;
  setAmount: (amount: string) => void;
  paymentMethod: string;
  setPaymentMethod: (method: string) => void;
  safeSymbol: string;
  rate: number;
  calculateCrypto: () => string;
  handleBuy: (e: React.FormEvent) => void;
  pricesLoading: boolean;
  getPriceBySymbol: (symbol: string) => any;
}

export const PurchaseForm: React.FC<PurchaseFormProps> = ({
  amount,
  setAmount,
  paymentMethod,
  setPaymentMethod,
  safeSymbol,
  rate,
  calculateCrypto,
  handleBuy,
  pricesLoading,
  getPriceBySymbol
}) => {
  return (
    <form onSubmit={handleBuy} className="space-y-4 mt-4">
      <div className="space-y-2">
        <label className="text-sm font-medium">Valor (USD)</label>
        <Input
          type="number"
          placeholder="0.00"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          disabled={pricesLoading}
        />
      </div>
      
      <div className="bg-muted p-3 rounded-md">
        <div className="flex justify-between text-sm mb-1">
          <span>Você receberá aproximadamente:</span>
          <span className="font-medium">{calculateCrypto()} {safeSymbol}</span>
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Taxa de câmbio:</span>
          <span className="flex items-center gap-1">
            1 {safeSymbol} = ${rate.toLocaleString()}
            {getPriceBySymbol(safeSymbol) ? (
              <span className="text-green-600">●</span>
            ) : (
              <span className="text-yellow-600">●</span>
            )}
          </span>
        </div>
        {!getPriceBySymbol(safeSymbol) && (
          <div className="text-xs text-yellow-600 mt-1">
            Preço offline - será atualizado automaticamente
          </div>
        )}
      </div>
      
      <div className="space-y-2">
        <label className="text-sm font-medium">Método de pagamento</label>
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant={paymentMethod === "card" ? "default" : "outline"}
            className="flex items-center justify-center gap-2"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setPaymentMethod("card");
            }}
          >
            <CreditCard className="h-4 w-4" />
            Cartão
          </Button>
          <Button
            type="button"
            variant={paymentMethod === "wallet" ? "default" : "outline"}
            className="flex items-center justify-center gap-2"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setPaymentMethod("wallet");
            }}
          >
            <Wallet className="h-4 w-4" />
            Saldo
          </Button>
        </div>
      </div>
      
      <div className="flex items-start gap-2 text-sm text-muted-foreground border border-border p-3 rounded-md">
        <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
        <p>
          Compras são processadas instantaneamente. Use seu saldo para transações mais rápidas ou cartão para depósitos maiores.
        </p>
      </div>
      
      <Button type="submit" className="w-full" disabled={pricesLoading}>
        Comprar {safeSymbol}
      </Button>
      
      <div className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
        <Shield className="h-3 w-3" />
        <span>Transação segura e criptografada</span>
      </div>
    </form>
  );
};
