import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  applyAccentPreset,
  persistAccentPreset,
  readAccentPreset,
} from "@/lib/theme/accentTheme";
import {
  applyColorMode,
  persistColorMode,
  readColorMode,
  type ColorMode,
} from "@/lib/theme/colorMode";

/**
 * Accent is always blue. Color mode (light/dark) comes from localStorage,
 * with profile preferences as a first-paint fallback when local is unset.
 */
export const ThemeManager = () => {
  const location = useLocation();
  const { profile } = useAuth();

  useEffect(() => {
    const applyTheme = () => {
      try {
        // Force blue accent (rosa removed).
        persistAccentPreset(readAccentPreset());

        const localMode = localStorage.getItem("whaile_color_mode");
        if (localMode === "light" || localMode === "dark") {
          applyColorMode(localMode);
          return;
        }

        const prefs = profile?.preferences as Record<string, unknown> | undefined;
        const fromProfile =
          prefs?.colorMode === "light" || prefs?.colorMode === "dark"
            ? (prefs.colorMode as ColorMode)
            : null;

        if (fromProfile) {
          persistColorMode(fromProfile);
          return;
        }

        applyColorMode(readColorMode());
      } catch (error) {
        console.error("Error applying theme in ThemeManager:", error);
        applyAccentPreset("blue");
        applyColorMode("dark");
      }
    };

    applyTheme();
    const delayedApply = setTimeout(applyTheme, 100);
    return () => clearTimeout(delayedApply);
  }, [location.pathname, profile]);

  return null;
};
