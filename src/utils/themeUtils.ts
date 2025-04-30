// Make sure this is not using any React hooks
export const applyThemeFromStorage = (): void => {
  try {
    const savedData = localStorage.getItem('whAileUserData');
    if (savedData) {
      const userData = JSON.parse(savedData);
      
      // Apply theme based on user preferences
      document.documentElement.setAttribute('data-theme', userData.theme || 'light');
      
      // For custom theme, apply custom color
      if (userData.theme === "custom" && userData.customThemeColor) {
        const hslColor = hexToHslConverter(userData.customThemeColor);
        document.documentElement.style.setProperty('--primary', hslColor);
        document.documentElement.style.setProperty('--accent', hslColor);
        document.documentElement.style.setProperty('--ring', hslColor);
        console.log("Applied custom theme color:", hslColor);
      }
    }
  } catch (error) {
    console.error("Error applying theme from storage:", error);
  }
};

export const hexToHslConverter = (hex: string): string => {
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
