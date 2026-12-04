import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  ACCENT_PRESETS,
  applyAccentPreset,
  persistAccentPreset,
  readAccentPreset,
  type AccentPreset,
} from "@/lib/theme/accentTheme";

function presetFromColor(color: unknown): AccentPreset | null {
  if (typeof color !== "string") return null;
  const hex = color.toLowerCase();
  if (hex === ACCENT_PRESETS.pink.hex.toLowerCase() || hex === "#ec4899") return "pink";
  if (
    hex === ACCENT_PRESETS.blue.hex.toLowerCase() ||
    hex === "#3b82f6" ||
    hex === "#6ba3f7"
  ) {
    return "blue";
  }
  return null;
}

/**
 * localStorage (`whaile_accent_preset`) is the immediate source of truth so a
 * Home/Settings toggle survives route changes. Profile is only used when local
 * has never been set (cross-device first paint).
 */
export const ThemeManager = () => {
  const location = useLocation();
  const { profile } = useAuth();

  useEffect(() => {
    const applyTheme = () => {
      try {
        const local = localStorage.getItem("whaile_accent_preset");
        if (local === "pink" || local === "blue") {
          applyAccentPreset(local);
          return;
        }

        const prefs = profile?.preferences as Record<string, unknown> | undefined;
        const fromProfile =
          prefs?.accentPreset === "pink" || prefs?.accentPreset === "blue"
            ? (prefs.accentPreset as AccentPreset)
            : presetFromColor(prefs?.customThemeColor);

        if (fromProfile) {
          persistAccentPreset(fromProfile);
          return;
        }

        applyAccentPreset(readAccentPreset());
      } catch (error) {
        console.error("Error applying theme in ThemeManager:", error);
      }
    };

    applyTheme();
    const delayedApply = setTimeout(applyTheme, 100);
    return () => clearTimeout(delayedApply);
  }, [location.pathname, profile]);

  return null;
};

export type { AccentPreset };
