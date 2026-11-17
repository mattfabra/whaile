let dialogPromise: ReturnType<typeof importDialog> | undefined;
const importDialog = () => import("@/components/trading/SwapDialog");

export function preloadSwap() {
  dialogPromise ??= importDialog();
  return dialogPromise;
}