import { describe, it, expect, beforeEach } from "vitest";
import {
  ACCENT_PRESETS,
  applyAccentPreset,
  persistAccentPreset,
  readAccentPreset,
  toggleAccentPreset,
} from "@/lib/theme/accentTheme";
import { persistColorMode, readColorMode, applyColorMode } from "@/lib/theme/colorMode";

describe("accentTheme", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("style");
    document.documentElement.removeAttribute("data-accent");
    document.documentElement.removeAttribute("data-color-mode");
  });

  it("mantém o destaque sempre azul (rosa removido)", () => {
    expect(readAccentPreset()).toBe("blue");
    persistAccentPreset("blue");
    expect(readAccentPreset()).toBe("blue");
    expect(document.documentElement.getAttribute("data-accent")).toBe("blue");
    expect(toggleAccentPreset()).toBe("blue");
  });

  it("aplica HSL do preset azul", () => {
    applyAccentPreset("blue");
    const primary = document.documentElement.style.getPropertyValue("--primary");
    expect(primary).toContain("%");
    expect(ACCENT_PRESETS.blue.hex).toBe("#6BA3F7");
  });
});

describe("colorMode", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-color-mode");
    document.documentElement.classList.remove("light", "dark");
  });

  it("persiste modo claro e escuro", () => {
    expect(readColorMode()).toBe("dark");
    persistColorMode("light");
    expect(readColorMode()).toBe("light");
    expect(document.documentElement.getAttribute("data-color-mode")).toBe("light");
    applyColorMode("dark");
    expect(document.documentElement.getAttribute("data-color-mode")).toBe("dark");
  });
});
