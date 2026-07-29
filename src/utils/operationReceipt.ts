/**
 * Standardized post-operation receipt.
 *
 * Every on-chain operation in Whaile (swap, staking/unstaking, liquidez,
 * renda real, emprestar) should call `emitOperationReceipt` on success so the
 * user always gets the SAME confirmation surface: a rich toast summarizing
 * what happened + the Solscan link.
 *
 * It is a plain function (not a hook) so services, hooks and components can
 * all call it from anywhere.
 */
import { toast } from "sonner";

export type OperationKind =
  | "swap"
  | "staking"
  | "unstaking"
  | "liquidez"
  | "liquidez_saque"
  | "farming"
  | "renda_real"
  | "renda_real_resgate"
  | "emprestar"
  | "resgatar"
  | "pegar_emprestado"
  | "pagar_emprestimo";

export interface OperationReceipt {
  kind: OperationKind | string;
  /** Optional override for the toast title. */
  title?: string;
  /** What left the wallet, e.g. "0,25 SOL". */
  sent?: string;
  /** What came back, e.g. "~1,02 bSOL". */
  received?: string;
  /** Free-form extra line, e.g. "Par SOL/USDC" or "APY 4,5%". */
  detail?: string;
  txSignature?: string;
}

const KIND_LABEL: Record<string, string> = {
  swap: "Troca realizada",
  staking: "Staking realizado",
  unstaking: "Resgate de staking realizado",
  liquidez: "Liquidez adicionada",
  liquidez_saque: "Liquidez retirada",
  farming: "Investimento realizado",
  renda_real: "Investimento em Renda Real realizado",
  renda_real_resgate: "Resgate de Renda Real realizado",
  emprestar: "Depósito realizado",
  resgatar: "Resgate realizado",
  pegar_emprestado: "Empréstimo realizado",
  pagar_emprestimo: "Empréstimo pago",
};

export function receiptTitle(kind: string): string {
  return KIND_LABEL[kind] || "Operação concluída";
}

/** Builds the one-line description shown under the toast title. */
export function receiptDescription(receipt: OperationReceipt): string {
  const parts: string[] = [];
  if (receipt.sent) parts.push(`Enviado: ${receipt.sent}`);
  if (receipt.received) parts.push(`Recebido: ${receipt.received}`);
  if (receipt.detail) parts.push(receipt.detail);
  if (!parts.length && receipt.txSignature) {
    parts.push(`Tx: ${receipt.txSignature.slice(0, 8)}...`);
  }
  return parts.join(" • ");
}

/**
 * Shows the standardized success receipt.
 * @param toastId when provided, replaces the in-flight progress toast.
 */
export function emitOperationReceipt(
  receipt: OperationReceipt,
  toastId?: string | number
) {
  if (toastId !== undefined) toast.dismiss(toastId);

  const link = receipt.txSignature
    ? `https://solscan.io/tx/${receipt.txSignature}`
    : "";

  toast.success(`✅ ${receipt.title || receiptTitle(receipt.kind)}`, {
    duration: 9000,
    description: receiptDescription(receipt) || undefined,
    action: link
      ? { label: "Ver no Solscan", onClick: () => window.open(link, "_blank") }
      : undefined,
  });

  // Let the rest of the app react (portfolio refresh, analytics, etc.)
  try {
    window.dispatchEvent(
      new CustomEvent("whaile-operation-completed", { detail: receipt })
    );
  } catch {
    /* SSR / non-browser safety */
  }
}
