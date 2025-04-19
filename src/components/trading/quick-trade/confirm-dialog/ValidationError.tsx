
import { AlertCircle } from "lucide-react";

interface ValidationErrorProps {
  isValid: boolean;
  errorMessage?: string;
}

export function ValidationError({ isValid, errorMessage }: ValidationErrorProps) {
  if (isValid) return null;

  return (
    <div className="flex items-center p-3 gap-2 text-destructive bg-destructive/10 rounded-md">
      <AlertCircle className="h-5 w-5 flex-shrink-0" />
      <div className="text-sm font-medium">
        {errorMessage || "Ocorreu um erro ao validar a transação. Verifique seu saldo."}
      </div>
    </div>
  );
}
