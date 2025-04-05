
import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { hexToHslConverter } from '@/utils/themeUtils';

export const ThemeManager = () => {
  const location = useLocation();

  // This component's sole responsibility is ensuring the theme is applied correctly
  useEffect(() => {
    const applyTheme = () => {
      try {
        const savedData = localStorage.getItem('whAileUserData');
        if (savedData) {
          const userData = JSON.parse(savedData);
          
          // For custom theme, reapply the theme color
          if (userData.theme === "custom" && userData.customThemeColor) {
            const hslColor = hexToHslConverter(userData.customThemeColor);
            document.documentElement.style.setProperty('--primary', hslColor);
            document.documentElement.style.setProperty('--accent', hslColor);
            document.documentElement.style.setProperty('--ring', hslColor);
            document.documentElement.setAttribute('data-theme', 'custom');
            console.log(`ThemeManager: Applied custom theme on route ${location.pathname}:`, hslColor);
          }
        }
      } catch (error) {
        console.error("Error applying theme in ThemeManager:", error);
      }
    };

    // Apply theme immediately
    applyTheme();
    
    // Apply again after a short delay to ensure it's applied after any route-specific CSS
    const delayedApply = setTimeout(() => {
      applyTheme();
    }, 100);
    
    return () => clearTimeout(delayedApply);
  }, [location.pathname]);

  // This is a utility component, it doesn't render anything
  return null;
};
