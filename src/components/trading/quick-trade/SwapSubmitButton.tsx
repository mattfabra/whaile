
import React from "react";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface SwapSubmitButtonProps {
  disabled: boolean;
  isSufficientBalance: boolean;
  fromCrypto: string;
  toCrypto: string;
  onClick: () => void;
  isLoading?: boolean;
}

export const SwapSubmitButton: React.FC<SwapSubmitButtonProps> = ({
  disabled,
  isSufficientBalance,
  fromCrypto,
  toCrypto,
  onClick,
  isLoading = false
}) => (
  <Button 
    className="w-full h-12 md:h-10 text-base md:text-sm font-medium mobile-button"
    disabled={disabled}
    onClick={onClick}
  >
    {isLoading ? (
      <>
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Carregando...
      </>
    ) : !isSufficientBalance
      ? "Saldo insuficiente"
      : `Trocar ${fromCrypto} por ${toCrypto}`}
  </Button>
);
