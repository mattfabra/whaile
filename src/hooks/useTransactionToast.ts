/**
 * useTransactionToast — standardized progress toast for on-chain operations.
 *
 * Lifecycle:
 *   start(label, id?) → shows loading toast "label..." with caller-supplied id
 *   confirm(id, sig)  → dismisses loading id, shows fresh success toast
 *   fail(id, err)     → dismisses loading id, shows fresh error toast
 *
 * Why caller-supplied ids: with sonner 1.5 + duration:Infinity + sequential
 * operations, letting sonner generate ids and updating in-place via { id }
 * is fragile — late dismisses from op N can collide with the loading id of
 * op N+1, leaving the new loading orphaned. Owning the id (UUID) eliminates
 * cross-operation collisions.
 */
import { toast } from "sonner";

function genId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `tx-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function useTransactionToast() {
  const start = (
    label: string = "Enviando à rede Solana",
    id?: string | number
  ): string | number => {
    const toastId = id ?? genId();
    toast.loading(`${label}...`, { id: toastId, duration: Infinity });
    return toastId;
  };

  /**
   * Called as soon as the signature is broadcast. Keeps the SAME toast id but
   * upgrades the copy and already exposes the Solscan link, so the user gets
   * immediate feedback instead of staring at "Enviando..." for 30-60s.
   */
  const sent = (
    toastId: string | number,
    txSignature?: string,
    label: string = "Confirmando na rede Solana"
  ) => {
    const link = txSignature ? `https://solscan.io/tx/${txSignature}` : "";
    toast.loading(`${label}...`, {
      id: toastId,
      duration: Infinity,
      description: txSignature ? `Tx: ${txSignature.slice(0, 8)}...` : undefined,
      action: link
        ? { label: "Ver no Solscan", onClick: () => window.open(link, "_blank") }
        : undefined,
    });
  };

  const confirm = (
    toastId: string | number,
    txSignature?: string,
    label: string = "Operação concluída"
  ) => {

    // Dismiss the loading first, then create a brand-new success toast.
    // Avoids any chance of the loading lingering if sonner internally lost
    // track of the id during sequential ops.
    toast.dismiss(toastId);
    const link = txSignature ? `https://solscan.io/tx/${txSignature}` : "";
    toast.success(`✅ ${label}`, {
      duration: 8000,
      description: txSignature ? `Tx: ${txSignature.slice(0, 8)}...` : undefined,
      action: link
        ? { label: "Ver no Solscan", onClick: () => window.open(link, "_blank") }
        : undefined,
    });
  };

  const pending = (
    toastId: string | number,
    txSignature?: string,
    label: string = "Transação enviada — confirmação pendente"
  ) => {
    toast.dismiss(toastId);
    const link = txSignature ? `https://solscan.io/tx/${txSignature}` : "";
    toast.warning(label, {
      duration: 10000,
      description: txSignature
        ? "A rede ainda pode confirmar a operação. Verifique no Solscan."
        : "A operação pode ter sido concluída. Atualize em alguns segundos.",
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
    toast.dismiss(toastId);
    toast.error(error || "Algo deu errado, tente novamente", {
      duration: 8000,
      action: onRetry
        ? { label: "Tentar novamente", onClick: onRetry }
        : undefined,
    });
  };

  const dismiss = (toastId: string | number) => {
    toast.dismiss(toastId);
  };

  return { start, sent, confirm, pending, fail, dismiss };
}
