import { useCallback } from "react";
import type { ConfirmationData, AlfredExecutionResult } from "@/hooks/useAlfredChat";
import type { ExecutionCallbacks } from "@/hooks/useAlfredOperationExecutor";
import { useTransactionToast } from "@/hooks/useTransactionToast";

const CONFIRMATION_TIMEOUT_MS = 30_000;

type ExecuteFn = (
  data: ConfirmationData,
  callbacks?: ExecutionCallbacks
) => Promise<AlfredExecutionResult>;

interface Params {
  execute: ExecuteFn;
  confirmOperation: (result?: AlfredExecutionResult) => Promise<void>;
  dismissConfirmation: () => void;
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

export function useAlfredModalExecution({
  execute,
  confirmOperation,
  dismissConfirmation,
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
    dismissConfirmation();

    try {
      const executionPromise = execute(snapshot, {
        onSignatureSent: (sig: string) => {
          capturedSignature = sig;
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
        txToast.confirm(progressToastId, sigToShow, "Operação concluída");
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
      await confirmOperation(finalResult);
    } catch (err: any) {
      console.error(`[${logPrefix}] execution error:`, err);
      txToast.fail(progressToastId, err?.message || "Erro inesperado");
      toastResolved = true;
      await confirmOperation({ success: false, error: err?.message || "Erro inesperado" });
    } finally {
      clearConfirmationTimer();
      if (!toastResolved) txToast.dismiss(progressToastId);
      dismissConfirmation();
    }
  }, [confirmOperation, dismissConfirmation, execute, logPrefix, txToast]);
}