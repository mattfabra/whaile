import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { hexToHslConverter } from '@/utils/themeUtils';
import { useAuth } from '@/contexts/AuthContext';
import {
  ACCENT_PRESETS,
  applyAccentPreset,
  persistAccentPreset,
  readAccentPreset,
  type AccentPreset,
} from '@/lib/theme/accentTheme';

export const ThemeManager = () => {
  const location = useLocation();
  const { profile } = useAuth();

  useEffect(() => {
    const applyTheme = () => {
      try {
        const prefs = profile?.preferences as Record<string, unknown> | undefined;
        const fromProfile = prefs?.accentPreset;
        if (fromProfile === 'pink' || fromProfile === 'blue') {
          persistAccentPreset(fromProfile);
          return;
        }

        const customColor = typeof prefs?.customThemeColor === 'string' ? prefs.customThemeColor : null;
        if (customColor?.toLowerCase() === ACCENT_PRESETS.pink.hex.toLowerCase()) {
          persistAccentPreset('pink');
          return;
        }
        if (customColor?.toLowerCase() === ACCENT_PRESETS.blue.hex.toLowerCase() || customColor === '#3B82F6') {
          persistAccentPreset('blue');
          return;
        }

        const preset = readAccentPreset();
        applyAccentPreset(preset);

        // Preferências antigas de cor custom (fora do duo azul/rosa) ainda aplicam.
        if (!localStorage.getItem('whaile_accent_preset') && customColor) {
          const hslColor = hexToHslConverter(customColor);
          const accentColor = typeof prefs?.accentColor === 'string' ? prefs.accentColor : null;
          const hslAccent = accentColor ? hexToHslConverter(accentColor) : hslColor;
          document.documentElement.style.setProperty('--primary', hslColor);
          document.documentElement.style.setProperty('--accent', hslAccent);
          document.documentElement.style.setProperty('--ring', hslColor);
          document.documentElement.style.setProperty('--wealth-crypto', hslColor);
          document.documentElement.setAttribute('data-theme', 'custom');
        }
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
