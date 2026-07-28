/**
 * Coalesce do evento `portfolio-updated`.
 *
 * Vários hooks (RWA, lending, staking) escutam o mesmo evento e, sem
 * coalesce, cada disparo agenda um refresh independente — multiplicando
 * chamadas RPC. Este utilitário agrupa disparos numa janela curta e
 * chama o handler duas vezes por rajada:
 *   - leading:  imediatamente ao primeiro evento (UI reage rápido)
 *   - trailing: ~delayMs após o último evento (garante estado final on-chain
 *     mesmo que a primeira leitura ainda não estivesse indexada)
 *
 * Se o handler puder rodar em paralelo sem problemas, isso dá a sensação
 * de "instantâneo" após operações do Alfred sem pesar no RPC.
 */
export function subscribeToPortfolioUpdate(
  handler: () => void | Promise<void>,
  delayMs = 700,
): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let leadingFiredAt = 0;
  const LEADING_COOLDOWN_MS = 400;

  const runHandler = (label: string) => {
    try {
      void handler();
    } catch (e) {
      console.warn(`[portfolioEvents] handler error (${label}):`, e);
    }
  };

  const onEvent = () => {
    const now = Date.now();
    if (now - leadingFiredAt > LEADING_COOLDOWN_MS) {
      leadingFiredAt = now;
      runHandler('leading');
    }
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      runHandler('trailing');
    }, delayMs);
  };

  window.addEventListener('portfolio-updated', onEvent);
  return () => {
    window.removeEventListener('portfolio-updated', onEvent);
    if (timer) clearTimeout(timer);
  };
}
