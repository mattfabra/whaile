import React from "react";
import { useOnchainAssets } from "@/hooks/useOnchainAssets";

interface WalletBalanceHintProps {
  symbol: string;
  /** Optional click handler to fill the max amount. */
  onUseMax?: (balance: number) => void;
  className?: string;
}

/**
 * Presentational hint showing how much of a token the user holds on-chain.
 * Read-only: never changes any operation flow.
 */
export const WalletBalanceHint: React.FC<WalletBalanceHintProps> = ({
  symbol,
  onUseMax,
  className,
}) => {
  const { getAssetBalance } = useOnchainAssets();
  const balance = getAssetBalance(symbol) || 0;

  const formatted = balance.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: balance > 0 && balance < 1 ? 6 : 4,
  });

  return (
    <div className={`flex items-center justify-between text-xs text-muted-foreground ${className || ""}`}>
      <span>
        Disponível na carteira: <span className="font-medium text-foreground">{formatted} {symbol}</span>
      </span>
      {onUseMax && balance > 0 && (
        <button
          type="button"
          onClick={() => onUseMax(balance)}
          className="text-primary font-medium hover:underline"
        >
          Usar máximo
        </button>
      )}
    </div>
  );
};
