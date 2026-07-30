import { useCallback } from "react";
import type { ConfirmationData, AlfredExecutionResult } from "@/hooks/useAlfredChat";
import type { ExecutionCallbacks } from "@/hooks/useAlfredOperationExecutor";
import { emitOperationReceipt } from "@/utils/operationReceipt";
import { watchSignature } from "@/utils/solanaConfirm";
import { toast } from "sonner";

/** Only used when the signature never confirms on-chain. */
const CONFIRMATION_TIMEOUT_MS = 45_000;
/** Absolute guard so the chat receipt/erro ALWAYS lands, even if a service hangs. */
const HARD_TIMEOUT_MS = 90_000;


type ExecuteFn = (
  data: ConfirmationData,
  callbacks?: ExecutionCallbacks
) => Promise<AlfredExecutionResult>;

interface Params {
  execute: ExecuteFn;
  confirmOperation: (
    result?: AlfredExecutionResult,
    executedData?: ConfirmationData
  ) => Promise<void>;
  dismissConfirmation: () => void;
  /** Marks the operation as in-flight so new proposals get queued instead of racing. */
  beginExecution?: (data: ConfirmationData) => void;
  logPrefix: string;
}

function makeToastId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `tx-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function isTimeoutError(error?: string) {
  return /demorou|timeout|confirmação|confirmada em 30s|30s/i.test(error || "");
}

/** Best-effort human summary of what the operation moved, for the receipt. */
function buildReceiptFields(
  snapshot: ConfirmationData,
  result: AlfredExecutionResult
) {
  const d: any = snapshot.details || {};
  const sent = d.de || d.from || d.enviado || d.quantidade || d.amount || undefined;
  const received =
    result.actualOutput && result.outputSymbol
      ? `~${result.actualOutput} ${result.outputSymbol}`
      : d.para || d.to || d.recebido || undefined;
  const detail =
    d.par || d.pool || d.produto || d.asset || d.apy || d.rendimento || undefined;

  return {
    sent: sent ? String(sent) : undefined,
    received: received ? String(received) : undefined,
    detail: detail ? String(detail) : undefined,
  };
}

export function useAlfredModalExecution({
  execute,
  confirmOperation,
  dismissConfirmation,
  beginExecution,
  logPrefix,
}: Params) {
  const txToast = useTransactionToast();

  return useCallback(async (snapshot: ConfirmationData) => {
    const progressToastId = makeToastId();
    let capturedSignature: string | undefined;
    let toastResolved = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let resolveRace: ((result: AlfredExecutionResult) => void) | null = null;

    const clearConfirmationTimer = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = null;
    };

    const armConfirmationTimeout = (sig: string) => {
      clearConfirmationTimer();
      timeoutId = setTimeout(() => {
        resolveRace?.({
          success: false,
          pending: true,
          txSignature: sig,
          error: "Transação enviada, mas a confirmação passou de 30s.",
        });
      }, CONFIRMATION_TIMEOUT_MS);
    };

    txToast.start("Enviando à rede Solana", progressToastId);
    // Lock the chat: any new proposal that arrives while this runs gets queued
    // instead of being wiped by this operation's completion.
    beginExecution?.(snapshot);
    dismissConfirmation();

    try {
      const executionPromise = execute(snapshot, {
        onSignatureSent: (sig: string) => {
          capturedSignature = sig;
          // Immediate feedback + Solscan link, same toast id.
          txToast.sent(progressToastId, sig);
          armConfirmationTimeout(sig);
        },
      });

      const result = await new Promise<AlfredExecutionResult>((resolve) => {
        resolveRace = resolve;
        executionPromise
          .then(resolve)
          .catch((err: any) => resolve({ success: false, error: err?.message || "Erro inesperado" }));
      });

      clearConfirmationTimer();
      const sigToShow = result.txSignature || capturedSignature;
      const finalResult: AlfredExecutionResult = { ...result, txSignature: sigToShow };

      if (finalResult.success) {
        const fields = buildReceiptFields(snapshot, finalResult);
        emitOperationReceipt(
          {
            kind: snapshot.operation || "swap",
            txSignature: sigToShow,
            ...fields,
          },
          progressToastId
        );
        window.dispatchEvent(new CustomEvent("portfolio-updated", {
          detail: { timestamp: Date.now(), source: "alfred-modal-execution" },
        }));
      } else if (finalResult.pending || (isTimeoutError(finalResult.error) && sigToShow)) {
        finalResult.pending = true;
        txToast.pending(progressToastId, sigToShow);
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent("portfolio-updated", {
            detail: { timestamp: Date.now(), source: "alfred-modal-timeout-refresh" },
          }));
        }, 5000);
      } else {
        txToast.fail(progressToastId, finalResult.error || "Operação falhou");
      }

      toastResolved = true;
      // Pass the executed snapshot so the chat receipt always describes THIS
      // operation, even if the user already asked for another one meanwhile.
      await confirmOperation(finalResult, snapshot);
    } catch (err: any) {
      console.error(`[${logPrefix}] execution error:`, err);
      txToast.fail(progressToastId, err?.message || "Erro inesperado");
      toastResolved = true;
      await confirmOperation({ success: false, error: err?.message || "Erro inesperado" }, snapshot);
    } finally {
      clearConfirmationTimer();
      if (!toastResolved) txToast.dismiss(progressToastId);
      // NOTE: no dismissConfirmation() here — a newer proposal may already be
      // on screen (flushed by confirmOperation) and must not be closed.
    }
  }, [beginExecution, confirmOperation, dismissConfirmation, execute, logPrefix, txToast]);
}
