/**
 * Light / dark color mode for Whaile.
 * Accent stays blue; rosa was removed from the appearance UI.
 */

export type ColorMode = "dark" | "light";

const STORAGE_KEY = "whaile_color_mode";
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

export function subscribeColorMode(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readColorMode(): ColorMode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // ignore
  }
  return "dark";
}

export function applyColorMode(mode: ColorMode) {
  const root = document.documentElement;
  root.setAttribute("data-color-mode", mode);
  root.classList.toggle("light", mode === "light");
  root.classList.toggle("dark", mode === "dark");
  // Keep color-scheme for native form controls / scrollbars
  root.style.colorScheme = mode;
}

export function persistColorMode(mode: ColorMode) {
  localStorage.setItem(STORAGE_KEY, mode);
  try {
    const raw = localStorage.getItem("whAileUserData");
    const data = raw ? JSON.parse(raw) : {};
    data.colorMode = mode;
    localStorage.setItem("whAileUserData", JSON.stringify(data));
  } catch {
    // ignore
  }
  applyColorMode(mode);
  notify();
}
