/**
 * useTransactionToast — standardized progress toast for on-chain operations.
 *
 * Lifecycle:
 *   start(label)        → shows loading toast "label..."
 *   confirm(sig, label) → updates to "✅ label concluído" with Solscan link
 *   fail(err, label)    → updates to error toast with optional retry
 */
import { toast } from "sonner";

export function useTransactionToast() {
  const start = (label: string = "Enviando à rede Solana") => {
    return toast.loading(`${label}...`, { duration: Infinity });
  };

  const confirm = (
    toastId: string | number,
    txSignature?: string,
    label: string = "Operação concluída"
  ) => {
    const link = txSignature ? `https://solscan.io/tx/${txSignature}` : "";
    toast.success(`✅ ${label}`, {
      id: toastId,
      duration: 8000,
      description: txSignature ? `Tx: ${txSignature.slice(0, 8)}...` : undefined,
      action: link
        ? { label: "Ver no Solscan", onClick: () => window.open(link, "_blank") }
        : undefined,
    });
  };

  const fail = (
    toastId: string | number,
    error: string,
    onRetry?: () => void
  ) => {
    toast.error(error || "Algo deu errado, tente novamente", {
      id: toastId,
      duration: 8000,
      action: onRetry
        ? { label: "Tentar novamente", onClick: onRetry }
        : undefined,
    });
  };

  const dismiss = (toastId: string | number) => {
    toast.dismiss(toastId);
  };

  return { start, confirm, fail, dismiss };
}
