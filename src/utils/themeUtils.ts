
export const hexToHslConverter = (hex: string): string => {
  // Remove the hash if it exists
  hex = hex.replace(/^#/, '');
  
  // Parse the hex values
  let r = parseInt(hex.slice(0, 2), 16) / 255;
  let g = parseInt(hex.slice(2, 4), 16) / 255;
  let b = parseInt(hex.slice(4, 6), 16) / 255;
  
  // Find the min and max values to compute the lightness
  let max = Math.max(r, g, b);
  let min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  
  if (max === min) {
    h = s = 0; // achromatic
  } else {
    let d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
      default: h = 0;
    }
    
    h /= 6;
  }
  
  h = Math.round(h * 360);
  s = Math.round(s * 100);
  l = Math.round(l * 100);
  
  return `${h} ${s}% ${l}%`;
};

export const applyThemeFromStorage = (): void => {
  try {
    const savedData = localStorage.getItem('whAileUserData');
    if (savedData) {
      const userData = JSON.parse(savedData);
      
      if (userData.theme === "light") {
        document.documentElement.classList.remove("dark");
        // Reset custom theme colors
        document.documentElement.style.removeProperty('--primary');
        document.documentElement.style.removeProperty('--accent');
        document.documentElement.style.removeProperty('--ring');
        document.documentElement.setAttribute('data-theme', 'light');
      } else if (userData.theme === "dark") {
        document.documentElement.classList.add("dark");
        // Reset custom theme colors
        document.documentElement.style.removeProperty('--primary');
        document.documentElement.style.removeProperty('--accent');
        document.documentElement.style.removeProperty('--ring');
        document.documentElement.setAttribute('data-theme', 'dark');
      } else if (userData.theme === "system") {
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        if (prefersDark) {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
        // Reset custom theme colors
        document.documentElement.style.removeProperty('--primary');
        document.documentElement.style.removeProperty('--accent');
        document.documentElement.style.removeProperty('--ring');
        document.documentElement.setAttribute('data-theme', 'system');
      } else if (userData.theme === "custom" && userData.customThemeColor) {
        const hslColor = hexToHslConverter(userData.customThemeColor);
        document.documentElement.style.setProperty('--primary', hslColor);
        document.documentElement.style.setProperty('--accent', hslColor);
        document.documentElement.style.setProperty('--ring', hslColor);
        document.documentElement.setAttribute('data-theme', 'custom');
        
        // Add special handling for white theme to improve button text readability
        if (userData.customThemeColor === "#ffffff") {
          document.documentElement.classList.add("white-theme");
        } else {
          document.documentElement.classList.remove("white-theme");
        }
        
        console.log("Applied custom theme color:", userData.customThemeColor, "as HSL:", hslColor);
      }
      
      // Apply animation settings
      if (userData.enableAnimations === false) {
        document.documentElement.classList.add("reduce-motion");
      } else {
        document.documentElement.classList.remove("reduce-motion");
      }
    }
  } catch (error) {
    console.error("Error applying theme from storage:", error);
  }
};
