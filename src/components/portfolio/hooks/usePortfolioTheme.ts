
import { useUserProfile } from "@/components/user/hooks/useUserProfile";

export const usePortfolioTheme = () => {
  const { userData } = useUserProfile();
  
  // Get the custom theme color or fallback to primary color
  const getThemeColor = () => {
    if (userData.theme === 'custom' && userData.customThemeColor) {
      return userData.customThemeColor;
    }
    return 'hsl(var(--primary))';
  };

  const themeColor = getThemeColor();
  
  // Convert hex to HSL if needed for gradients
  const hexToHsl = (hex: string) => {
    // Strip outer hsl(...) wrappers so callers can safely template `hsl(${hslColor})`
    if (hex.startsWith('hsl(') && hex.endsWith(')')) {
      return hex.slice(4, -1);
    }
    if (hex.startsWith('hsl')) return hex;

    // Convert hex to RGB first
    let r = 0, g = 0, b = 0;
    if (hex.length === 4) {
      r = parseInt(hex[1] + hex[1], 16);
      g = parseInt(hex[2] + hex[2], 16);
      b = parseInt(hex[3] + hex[3], 16);
    } else if (hex.length === 7) {
      r = parseInt(hex.substring(1, 3), 16);
      g = parseInt(hex.substring(3, 5), 16);
      b = parseInt(hex.substring(5, 7), 16);
    }
    
    // Then to HSL
    r /= 255;
    g /= 255;
    b /= 255;
    
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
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

  const hslColor = hexToHsl(themeColor);

  return {
    themeColor,
    hslColor,
    isCustomTheme: userData.theme === 'custom'
  };
};
