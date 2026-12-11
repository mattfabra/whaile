/** Mobile app shell: page scroll lives here so Safari chrome stays expanded. */
export const APP_SHELL_SCROLL_ID = "app-shell-scroll";

export function getAppShellScrollEl(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  return document.getElementById(APP_SHELL_SCROLL_ID);
}

/** Vertical scroll offset of the app shell, or window when desktop/document scrolls. */
export function getAppScrollY(): number {
  const shell = getAppShellScrollEl();
  if (shell) return shell.scrollTop;
  return typeof window !== "undefined" ? window.scrollY : 0;
}

export function resetAppScrollTop(): void {
  const shell = getAppShellScrollEl();
  if (shell && shell.scrollTop !== 0) {
    shell.scrollTop = 0;
    return;
  }
  if (typeof window !== "undefined" && window.scrollY !== 0) {
    window.scrollTo(0, 0);
  }
}
