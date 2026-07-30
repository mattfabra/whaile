/**
 * Fast signature confirmation watcher.
 *
 * Services often keep doing extra work (re-quoting, refreshing positions,
 * writing to the DB) after a transaction is already confirmed on-chain, which
 * delays the user-facing receipt by many seconds — sometimes past the 30s
 * "pode ter sido concluída" fallback. This polls the signature status directly
 * so we can emit the receipt the moment the network confirms it.
 */
import { getSolanaConnection } from "@/services/solana/rpc";

export interface FastConfirmResult {
  confirmed: boolean;
  error?: string;
}

export function watchSignature(
  signature: string,
  onSettled: (result: FastConfirmResult) => void,
  opts: { intervalMs?: number; timeoutMs?: number } = {}
): () => void {
  const intervalMs = opts.intervalMs ?? 700;
  const timeoutMs = opts.timeoutMs ?? 45_000;
  const started = Date.now();
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const stop = () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    timer = null;
  };

  const poll = async () => {
    if (stopped) return;
    try {
      const conn = getSolanaConnection();
      const { value } = await conn.getSignatureStatuses([signature], {
        searchTransactionHistory: false,
      });
      const status = value?.[0];
      if (status) {
        if (status.err) {
          stop();
          onSettled({ confirmed: false, error: "A transação falhou na rede Solana." });
          return;
        }
        if (
          status.confirmationStatus === "confirmed" ||
          status.confirmationStatus === "finalized"
        ) {
          stop();
          onSettled({ confirmed: true });
          return;
        }
      }
    } catch {
      /* transient RPC error — keep polling */
    }
    if (stopped) return;
    if (Date.now() - started > timeoutMs) {
      stop();
      return;
    }
    timer = setTimeout(poll, intervalMs);
  };

  timer = setTimeout(poll, 400);
  return stop;
}
