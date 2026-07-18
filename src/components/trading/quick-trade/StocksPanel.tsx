/**
 * StocksPanel — aba "Ações" do card Comprar Tokens.
 *
 * Reutiliza useSwapPanelState (mesma engine do Quick Trade) mas com UI simplificada:
 * - Dropdown de ação (whitelist: xStocks da Backed Finance)
 * - Dropdown de pagamento (SOL / USDC / USDT)
 * - Input de valor no token de pagamento
 * - Executa como SWAP via Jupiter
 */

import React, { useEffect, useMemo } from "react";
import { Label } from "@/components/ui/label";
import { Search } from "lucide-react";
import { useSwapPanelState } from "./useSwapPanelState";
import { SwapAmountInput } from "./SwapAmountInput";
import { SwapActionSection } from "./SwapActionSection";
import { CryptoDropdown } from "./CryptoDropdown";
import { XSTOCKS, XSTOCK_SYMBOLS, PAY_WITH_TOKENS } from "@/config/xstocks";
import { TradeFormProps } from "../types";

export const StocksPanel: React.FC<TradeFormProps> = ({ onConfirm }) => {
  const swap = useSwapPanelState(onConfirm, "SOL");

  // Força "para" ficar sempre um xStock e "com que pagar" um dos aceitos
  useEffect(() => {
    if (!swap.toCrypto) swap.setToCrypto(XSTOCK_SYMBOLS[0]);
    if (!swap.fromCrypto || !PAY_WITH_TOKENS.includes(swap.fromCrypto.toUpperCase())) {
      swap.setFromCrypto("SOL");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedStock = useMemo(
    () => XSTOCKS.find((s) => s.symbol.toUpperCase() === swap.toCrypto.toUpperCase()),
    [swap.toCrypto],
  );

  return (
    <div className="space-y-4">
      <div>
        <Label className="flex items-center gap-2 mb-1.5">
          <Search className="h-3.5 w-3.5" />
          Ação
        </Label>
        <CryptoDropdown
          value={swap.toCrypto}
          onChange={swap.setToCrypto}
          customTokens={XSTOCKS.map(s => ({
            symbol: s.symbol,
            name: s.name,
            address: s.mint,
            decimals: s.decimals,
            logoURI: s.logoURI,
          }))}
          placeholder="Selecione a ação"
        />
        {selectedStock && (
          <p className="text-xs text-muted-foreground mt-1.5">
            {selectedStock.name} — ticker {selectedStock.ticker}
          </p>
        )}
      </div>

      <div>
        <Label>Pagar com</Label>
        <CryptoDropdown
          value={swap.fromCrypto}
          onChange={swap.setFromCrypto}
          whitelist={PAY_WITH_TOKENS}
          placeholder="Escolha o token para pagar"
        />
      </div>

      <SwapAmountInput
        amount={swap.amount}
        balance={swap.fromCryptoBalance}
        onAmountChange={swap.handleAmountChange}
        onMaxClick={swap.handleMaxClick}
        cryptoSymbol={swap.fromCrypto}
        extraActions={
          <>
            {[1, 0.5].map((qty) => {
              const canCalc = swap.toCryptoPrice > 0 && swap.fromCryptoPrice > 0;
              const payAmount = canCalc
                ? (qty * swap.toCryptoPrice) / swap.fromCryptoPrice
                : 0;
              return (
                <button
                  key={qty}
                  type="button"
                  disabled={!canCalc}
                  onClick={() => swap.handleAmountChange(payAmount.toFixed(6))}
                  className="h-6 px-2 text-xs rounded-md bg-muted hover:bg-muted/70 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  title={canCalc ? `≈ ${payAmount.toFixed(4)} ${swap.fromCrypto}` : "Aguardando preço"}
                >
                  {qty === 1 ? "1 ação" : "0,5 ação"}
                </button>
              );
            })}
          </>
        }
      />

      <SwapActionSection
        parsedAmount={swap.parsedAmount}
        fromCrypto={swap.fromCrypto}
        toCrypto={swap.toCrypto}
        isSufficientBalance={swap.isSufficientBalance}
        fromCryptoPrice={swap.fromCryptoPrice}
        toCryptoPrice={swap.toCryptoPrice}
        prices={swap.prices}
        onConfirm={swap.handleConfirm}
        isLoading={swap.isLoading}
        canCalculate={swap.canCalculate}
        jupiterQuote={swap.jupiterQuote}
        quoteError={swap.quoteError}
      />

      <p className="text-[11px] text-muted-foreground text-center leading-relaxed pt-1">
        Ações tokenizadas lastreadas 1:1 pela Backed Finance (Suíça).
        Negociação 24/7 na Solana. Dividendos refletidos no preço.
      </p>
    </div>
  );
};
