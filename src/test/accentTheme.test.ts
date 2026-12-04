import { describe, it, expect, beforeEach } from "vitest";
import {
  ACCENT_PRESETS,
  applyAccentPreset,
  persistAccentPreset,
  readAccentPreset,
  toggleAccentPreset,
} from "@/lib/theme/accentTheme";

describe("accentTheme", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("style");
  });

  it("persiste e alterna entre azul e rosa", () => {
    expect(readAccentPreset()).toBe("blue");
    persistAccentPreset("pink");
    expect(readAccentPreset()).toBe("pink");
    expect(document.documentElement.getAttribute("data-accent")).toBe("pink");
    expect(toggleAccentPreset()).toBe("blue");
    expect(readAccentPreset()).toBe("blue");
  });

  it("aplica HSL do preset rosa #EA34B0", () => {
    applyAccentPreset("pink");
    const primary = document.documentElement.style.getPropertyValue("--primary");
    expect(primary).toContain("%");
    expect(ACCENT_PRESETS.pink.hex).toBe("#EA34B0");
  });
});
