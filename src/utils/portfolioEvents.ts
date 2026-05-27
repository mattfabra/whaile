/**
 * Coalesce do evento `portfolio-updated`.
 *
 * Vários hooks (RWA, lending, staking) escutam o mesmo evento e, sem coalesce,
 * cada disparo agendava um refresh independente — multiplicando chamadas RPC.
 *
 * `subscribeToPortfolioUpdate(handler, delayMs)` agrupa todos os eventos
 * recebidos numa janela e dispara o handler UMA vez (trailing).
 */
export function subscribeToPortfolioUpdate(
  handler: () => void | Promise<void>,
  delayMs = 2500,
): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const onEvent = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      try {
        void handler();
      } catch (e) {
        console.warn('[portfolioEvents] handler error:', e);
      }
    }, delayMs);
  };
  window.addEventListener('portfolio-updated', onEvent);
  return () => {
    window.removeEventListener('portfolio-updated', onEvent);
    if (timer) clearTimeout(timer);
  };
}
