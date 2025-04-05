
import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';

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
            const hexToHsl = (hex: string) => {
              // Remove the hash if it exists
              hex = hex.replace(/^#/, '');
              
              // Parse the hex values
              let r = parseInt(hex.slice(0, 2), 16) / 255;
              let g = parseInt(hex.slice(2, 4), 16) / 255;
              let b = parseInt(hex.slice(4, 6), 16) / 255;
              
              // Find the min and max values to compute the lightness
              let max = Math.max(r, g, b);
              let min = Math.min(r, g, b);
              let h = 0, s = 0, l = (max + min) / 2;
              
              if (max !== min) {
                let d = max - min;
                s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
                
                switch (max) {
                  case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                  case g: h = (b - r) / d + 2; break;
                  case b: h = (r - g) / d + 4; break;
                }
                
                h /= 6;
              }
              
              h = Math.round(h * 360);
              s = Math.round(s * 100);
              l = Math.round(l * 100);
              
              return `${h} ${s}% ${l}%`;
            };
            
            const hslColor = hexToHsl(userData.customThemeColor);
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
