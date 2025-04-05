
import { Button } from "@/components/ui/button";
import { GraduationCap, Users, Wallet } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { UserProfile } from "@/components/user/UserProfile";
import { useEffect } from "react";

export const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Ensure theme is applied whenever Header is rendered or route changes
  useEffect(() => {
    try {
      const savedData = localStorage.getItem('whAileUserData');
      if (savedData) {
        const userData = JSON.parse(savedData);
        
        if (userData.theme === "custom" && userData.customThemeColor) {
          // Convert hex to HSL for CSS variables
          const hexToHsl = (hex) => {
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
          
          const hslColor = hexToHsl(userData.customThemeColor);
          document.documentElement.style.setProperty('--primary', hslColor);
          document.documentElement.style.setProperty('--accent', hslColor);
          document.documentElement.style.setProperty('--ring', hslColor);
          document.documentElement.setAttribute('data-theme', 'custom');
          console.log(`Custom theme reapplied in Header for route ${location.pathname}:`, hslColor);
        }
      }
    } catch (error) {
      console.error("Error reapplying theme in Header:", error);
    }
  }, [location.pathname]); // Re-apply when route changes
  
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="px-4 py-3">
        <div className="flex flex-col items-center">
          <div className="flex items-center justify-between w-full">
            <div className="w-10"></div>
            <div className="flex flex-col items-center">
              <h1 className="text-2xl font-bold text-center">🐳 WhAiLe</h1>
              <p className="text-xs text-muted-foreground text-center">Your AI-Powered Crypto Wallet</p>
            </div>
            <UserProfile />
          </div>
        </div>
        <div className="flex justify-center items-center gap-2 mt-3">
          <Button 
            onClick={() => navigate('/education')}
            variant="outline"
            className="gap-1 px-3 py-1"
            size="sm"
          >
            <GraduationCap className="h-4 w-4" />
            <span className="text-xs">Education</span>
          </Button>
          <Button 
            onClick={() => navigate('/community')}
            variant="outline"
            className="gap-1 px-3 py-1"
            size="sm"
          >
            <Users className="h-4 w-4" />
            <span className="text-xs">Community</span>
          </Button>
          <Button 
            onClick={() => navigate('/deposit')}
            variant="outline"
            className="gap-1 px-3 py-1"
            size="sm"
          >
            <Wallet className="h-4 w-4" />
            <span className="text-xs">Deposit</span>
          </Button>
        </div>
      </div>
    </header>
  );
};
