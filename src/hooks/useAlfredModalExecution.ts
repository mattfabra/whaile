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
  return useCallback(async (snapshot: ConfirmationData) => {
    let capturedSignature: string | undefined;
    let settled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    let hardTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let stopWatch: (() => void) | null = null;
    let resolveRace: ((result: AlfredExecutionResult) => void) | null = null;

    const settle = (result: AlfredExecutionResult) => {
      if (settled) return;
      settled = true;
      resolveRace?.(result);
    };

    const clearTimers = () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (hardTimeoutId) clearTimeout(hardTimeoutId);
      timeoutId = null;
      hardTimeoutId = null;
      stopWatch?.();
      stopWatch = null;
    };

    // No in-flight toast: the receipt in the chat is the single feedback surface.
    beginExecution?.(snapshot);
    dismissConfirmation();

    hardTimeoutId = setTimeout(() => {
      settle({
        success: false,
        pending: !!capturedSignature,
        txSignature: capturedSignature,
        error: capturedSignature
          ? "Transação enviada, mas a confirmação demorou demais."
          : "A operação não respondeu a tempo.",
      });
    }, HARD_TIMEOUT_MS);

    try {
      const executionPromise = execute(snapshot, {
        onSignatureSent: (sig: string) => {
          capturedSignature = sig;
          // Confirm straight from the network so the receipt lands as soon as
          // the block confirms — not after the service finishes its bookkeeping.
          stopWatch = watchSignature(
            sig,
            (res) => {
              if (res.confirmed) {
                settle({ success: true, txSignature: sig });
              } else if (res.error) {
                settle({ success: false, txSignature: sig, error: res.error });
              }
            },
            { timeoutMs: CONFIRMATION_TIMEOUT_MS }
          );
          if (timeoutId) clearTimeout(timeoutId);
          timeoutId = setTimeout(() => {
            settle({
              success: false,
              pending: true,
              txSignature: sig,
              error: "Transação enviada, mas a confirmação passou de 45s.",
            });
          }, CONFIRMATION_TIMEOUT_MS);
        },
      });

      const result = await new Promise<AlfredExecutionResult>((resolve) => {
        resolveRace = resolve;
        if (settled) return; // already settled synchronously
        executionPromise
          .then((r) => {
            settled = true;
            resolve(r);
          })
          .catch((err: any) => {
            settled = true;
            resolve({ success: false, error: err?.message || "Erro inesperado" });
          });
      });

      clearTimers();
      const sigToShow = result.txSignature || capturedSignature;
      const finalResult: AlfredExecutionResult = { ...result, txSignature: sigToShow };

      // Chat receipt FIRST — it is the primary confirmation surface.
      await confirmOperation(finalResult, snapshot);

      if (finalResult.success) {
        const fields = buildReceiptFields(snapshot, finalResult);
        emitOperationReceipt({
          kind: snapshot.operation || "swap",
          txSignature: sigToShow,
          ...fields,
        });
        window.dispatchEvent(new CustomEvent("portfolio-updated", {
          detail: { timestamp: Date.now(), source: "alfred-modal-execution" },
        }));
      } else if (finalResult.pending || (isTimeoutError(finalResult.error) && sigToShow)) {
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent("portfolio-updated", {
            detail: { timestamp: Date.now(), source: "alfred-modal-timeout-refresh" },
          }));
        }, 5000);
      } else {
        toast.error(finalResult.error || "Operação falhou", { duration: 6000 });
      }
    } catch (err: any) {
      console.error(`[${logPrefix}] execution error:`, err);
      await confirmOperation({ success: false, error: err?.message || "Erro inesperado" }, snapshot);
    } finally {
      clearTimers();
      // NOTE: no dismissConfirmation() here — a newer proposal may already be
      // on screen (flushed by confirmOperation) and must not be closed.
    }
  }, [beginExecution, confirmOperation, dismissConfirmation, execute, logPrefix]);

}
