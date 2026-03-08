
import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { hexToHslConverter } from '@/utils/themeUtils';
import { useAuth } from '@/contexts/AuthContext';

export const ThemeManager = () => {
  const location = useLocation();
  const { profile } = useAuth();

  useEffect(() => {
    const applyTheme = () => {
      try {
        // First try from profile (Supabase), then fallback to localStorage
        const prefs = profile?.preferences;
        let customColor = prefs?.customThemeColor;
        let accentColor = prefs?.accentColor;

        if (!customColor) {
          const savedData = localStorage.getItem('whAileUserData');
          if (savedData) {
            const userData = JSON.parse(savedData);
            if (userData.theme === "custom" && userData.customThemeColor) {
              customColor = userData.customThemeColor;
              accentColor = userData.accentColor;
            }
          }
        }

        if (customColor) {
          const hslColor = hexToHslConverter(customColor);
          const hslAccent = accentColor ? hexToHslConverter(accentColor) : hslColor;
          document.documentElement.style.setProperty('--primary', hslColor);
          document.documentElement.style.setProperty('--accent', hslAccent);
          document.documentElement.style.setProperty('--ring', hslColor);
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
