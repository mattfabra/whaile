
import React from "react";
import { Button } from "@/components/ui/button";

interface SwapSubmitButtonProps {
  disabled: boolean;
  isSufficientBalance: boolean;
  fromCrypto: string;
  toCrypto: string;
  onClick: () => void;
}

export const SwapSubmitButton: React.FC<SwapSubmitButtonProps> = ({
  disabled,
  isSufficientBalance,
  fromCrypto,
  toCrypto,
  onClick
}) => (
  <Button 
    className="w-full"
    disabled={disabled}
    onClick={onClick}
  >
    {!isSufficientBalance
      ? "Saldo insuficiente"
      : `Trocar ${fromCrypto} por ${toCrypto}`}
  </Button>
);
