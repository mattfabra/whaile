import { describe, expect, it, beforeEach, afterEach } from "vitest";
import {
  APP_SHELL_SCROLL_ID,
  getAppScrollY,
  getAppShellScrollEl,
  resetAppScrollTop,
} from "@/lib/layout/appShellScroll";

describe("appShellScroll", () => {
  let shell: HTMLDivElement;

  beforeEach(() => {
    shell = document.createElement("div");
    shell.id = APP_SHELL_SCROLL_ID;
    Object.defineProperty(shell, "scrollTop", {
      configurable: true,
      get() {
        return (this as HTMLDivElement & { _top?: number })._top ?? 0;
      },
      set(v: number) {
        (this as HTMLDivElement & { _top?: number })._top = v;
      },
    });
    document.body.appendChild(shell);
  });

  afterEach(() => {
    shell.remove();
  });

  it("reads and resets the app shell scroller", () => {
    expect(getAppShellScrollEl()).toBe(shell);
    shell.scrollTop = 120;
    expect(getAppScrollY()).toBe(120);
    resetAppScrollTop();
    expect(shell.scrollTop).toBe(0);
  });
});
